import { createHmac, timingSafeEqual } from 'node:crypto';
import { SUPABASE_URL } from '@/lib/supabase/env';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Recebe os avisos da Kiwify (compra aprovada, reembolso, chargeback) e libera ou encerra o acesso.
// Variáveis necessárias na Vercel: SUPABASE_SERVICE_ROLE_KEY e KIWIFY_TOKEN.

type Payload = {
  order_id?: string;
  order_status?: string;
  webhook_event_type?: string;
  Customer?: { email?: string; full_name?: string; first_name?: string; last_name?: string; mobile?: string; phone?: string; CPF?: string; cpf?: string };
  Product?: { product_id?: string };
};

// Todos os IDs de produto do pedido: o produto principal e os de order bump.
// A Kiwify pode mandar os extras dentro do mesmo aviso (em listas) ou num aviso separado por produto;
// os dois casos funcionam, e só são liberados produtos cadastrados no site com esse ID.
function idsDeProduto(dados: unknown): string[] {
  const ids: string[] = [];
  const visitar = (v: unknown, nivel: number) => {
    if (nivel > 5 || v === null || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach((x) => visitar(x, nivel + 1)); return; }
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if (k === 'product_id' && (typeof x === 'string' || typeof x === 'number') && String(x).trim()) ids.push(String(x).trim());
      else if (k !== 'Customer') visitar(x, nivel + 1);
    }
  };
  const principal = (dados as Payload)?.Product?.product_id;
  if (principal) ids.push(String(principal).trim());
  visitar(dados, 0);
  return [...new Set(ids)].slice(0, 10);
}

function assinaturaValida(corpo: string, assinatura: string | null, token: string): boolean {
  if (!assinatura) return false;
  const esperada = createHmac('sha1', token).update(corpo).digest('hex');
  const a = Buffer.from(esperada);
  const b = Buffer.from(assinatura);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const token = process.env.KIWIFY_TOKEN;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !chave) return NextResponse.json({ erro: 'integração não configurada' }, { status: 503 });

  const corpo = await request.text();
  let dados: Payload;
  try {
    dados = JSON.parse(corpo) as Payload;
  } catch {
    return NextResponse.json({ erro: 'corpo inválido' }, { status: 400 });
  }

  const admin = createClient(SUPABASE_URL, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const order = String(dados.order_id ?? '');
  const evento = String(dados.webhook_event_type ?? dados.order_status ?? '');
  const email = String(dados.Customer?.email ?? '');
  const produtos = idsDeProduto(dados);
  const produto = produtos.join(',');

  // o registro de eventos guarda só o necessário (sem CPF, telefone ou endereço); nome, CPF e telefone vão para a tabela
  // dados_comprador, usada apenas na marca d'água do PDF
  const registrar = (resultado: string) =>
    admin.from('eventos_kiwify').insert({
      order_id: order,
      evento,
      email,
      produto_kiwify: produto,
      // guarda também os nomes dos campos do aviso (sem os valores), para conferir o formato dos order bumps
      payload: { order_status: dados.order_status ?? null, webhook_event_type: dados.webhook_event_type ?? null, campos: Object.keys(dados ?? {}) },
      resultado,
    });

  if (!assinaturaValida(corpo, request.nextUrl.searchParams.get('signature'), token)) {
    await registrar('assinatura inválida');
    return NextResponse.json({ erro: 'assinatura inválida' }, { status: 401 });
  }

  const status = String(dados.order_status ?? '').toLowerCase();
  const tipo = String(dados.webhook_event_type ?? '').toLowerCase();
  let resultado = 'ignorado';

  if (status === 'paid' || tipo === 'order_approved' || tipo === 'compra_aprovada') {
    // libera cada produto do pedido (principal + order bumps)
    const partes: string[] = [];
    for (const id of produtos) {
      const { data, error } = await admin.rpc('kiwify_compra_aprovada', { p_email: email, p_produto_kiwify: id, p_order: order });
      partes.push(`${id}: ${error ? `erro: ${error.message}` : String(data)}`);
    }
    resultado = partes.length ? partes.join(' | ') : 'sem produto no aviso';
    // dados de quem comprou, para a marca d'água do PDF
    const c = dados.Customer ?? {};
    const nome = String(c.full_name ?? `${c.first_name ?? ''} ${c.last_name ?? ''}`).trim();
    const cpf = String(c.CPF ?? c.cpf ?? '').replace(/\D/g, '');
    const telefone = String(c.mobile ?? c.phone ?? '').replace(/\D/g, '');
    if (email && nome && cpf.length === 11 && telefone.length >= 10) {
      await admin.from('dados_comprador').upsert(
        { email: email.toLowerCase().trim(), nome, cpf, telefone, origem: 'kiwify', atualizado_em: new Date().toISOString() },
        { onConflict: 'email' });
    }
  } else if (status === 'refunded' || tipo === 'order_refunded' || tipo === 'compra_reembolsada') {
    const { data, error } = await admin.rpc('kiwify_compra_cancelada', { p_order: order, p_status: 'reembolsada' });
    resultado = error ? `erro: ${error.message}` : String(data);
  } else if (status === 'chargedback' || tipo === 'chargeback') {
    const { data, error } = await admin.rpc('kiwify_compra_cancelada', { p_order: order, p_status: 'cancelada' });
    resultado = error ? `erro: ${error.message}` : String(data);
  }

  await registrar(resultado);
  return NextResponse.json({ ok: true, resultado });
}
