import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Link curto dos PDFs e QR Codes: metodo120concursos.com.br/p/apostila-ma
// Leva direto para o pagamento (link de compra da Kiwify cadastrado no painel).
// Se o produto ainda não tem link ou não está à venda, leva para a página do produto ou do concurso.
// Assim, trocar o link da Kiwify no painel não quebra os PDFs já entregues.
const CODIGOS: Record<string, { slug: string; reserva: string }> = {
  'apostila-ma': { slug: 'apostila-bizurada-detran-ma', reserva: '/detran-ma#materiais' },
  'simulados-ma': { slug: 'simulados-detran-ma', reserva: '/detran-ma#materiais' },
  'caderno-ma': { slug: 'caderno-500-questoes-detran-ma', reserva: '/detran-ma#materiais' },
  'historia-ma': { slug: 'historia-maranhao-detran-ma', reserva: '/detran-ma#materiais' },
  'combo-ma': { slug: 'combo-detran-ma', reserva: '/detran-ma#materiais' },
  'analista-ma': { slug: 'apostila-bizurada-detran-ma-analista', reserva: '/detran-ma#materiais' },
  'combo-apostilas-ma': { slug: 'combo-apostilas-detran-ma', reserva: '/detran-ma#combo' },
  'detran-ma': { slug: '', reserva: '/detran-ma' },
};

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const alvo = CODIGOS[codigo.toLowerCase()];
  const ir = (destino: string) => NextResponse.redirect(new URL(destino, request.url), 307);
  if (!alvo) return ir('/loja');
  if (!alvo.slug) return ir(alvo.reserva);
  try {
    const supabase = await createClient();
    const { data } = await supabase.from('produtos').select('slug, checkout_url, venda_aberta').eq('slug', alvo.slug).maybeSingle();
    const p = data as { slug: string; checkout_url: string | null; venda_aberta: boolean } | null;
    if (p?.venda_aberta && p.checkout_url && /^https:\/\//.test(p.checkout_url)) return NextResponse.redirect(p.checkout_url, 307);
    if (p?.venda_aberta) return ir(`/curso/${p.slug}`);
  } catch { /* sem conexão: vai para a página do concurso */ }
  return ir(alvo.reserva);
}
