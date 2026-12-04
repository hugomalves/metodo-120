import type { SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase/env';

// Produtos à venda (cadastrados no painel) e o que o aluno já comprou
export type Produto = {
  id: string; slug: string; nome: string; tipo: 'curso' | 'banco' | 'mentoria' | 'simulados';
  descricao: string | null; preco: string | null; beneficios: string[]; edital_id: string | null;
  destaque: boolean; selo: string | null; ordem: number; checkout_url: string | null; venda_aberta: boolean; imagem_path: string | null; gratuito?: boolean;
};

// endereço público da imagem do produto (bucket 'vitrine'); sem imagem cadastrada, o cartão mostra um quadrado com o nome da carreira
export const urlImagemProduto = (caminho: string | null | undefined) =>
  caminho ? `${SUPABASE_URL}/storage/v1/object/public/vitrine/${caminho}` : null;

// "R$ 27,90 ou 6x de R$ 5,24" -> { principal: 'R$ 27,90', parcelas: 'ou 6x de R$ 5,24' } (o parcelamento aparece menor)
export function partesPreco(preco: string | null | undefined): { principal: string; parcelas: string | null } {
  const t = (preco ?? '').trim();
  const m = t.match(/^(.+?)\s+(ou\s+.+)$/i);
  return m ? { principal: m[1], parcelas: m[2] } : { principal: t, parcelas: null };
}

// capas que já vêm com o site (a imagem enviada no painel, se houver, vence estas)
export const CAPAS_DO_SITE: Record<string, string> = {
  'apostila-bizurada-detran-ma': '/img/detran-ma/capa-apostila.webp',
  'simulados-detran-ma': '/img/detran-ma/capa-simulados.webp',
  'caderno-500-questoes-detran-ma': '/img/detran-ma/capa-caderno.webp',
  'historia-maranhao-detran-ma': '/img/detran-ma/capa-historia.webp',
  'apostila-bizurada-detran-ma-analista': '/img/detran-ma/capa-apostila-analista.webp',
  'combo-apostilas-detran-ma': '/img/detran-ma/capa-combo.webp',
};

// Concursos com página própria (todos os materiais juntos). Os dois cargos do Detran MA ficam na mesma página.
export const PAGINA_DO_EDITAL: Record<string, string> = {
  'detran-ma-assistente-transito': '/detran-ma',
  'detran-ma-analista-transito': '/detran-ma',
};
// produtos do Detran MA (apostilas, simulados, caderno, história e combos): o endereço de todos tem "detran-ma"
export const ehDoDetranMa = (slug: string) => slug.includes('detran-ma');
export const imagemDoProduto = (p: { slug: string; imagem_path?: string | null }) => urlImagemProduto(p.imagem_path) ?? CAPAS_DO_SITE[p.slug] ?? null;

export async function carregarLoja(supabase: SupabaseClient, alunoId: string) {
  const [{ data: p }, { data: m }] = await Promise.all([
    supabase.from('produtos').select('id, slug, nome, tipo, descricao, preco, beneficios, edital_id, destaque, selo, ordem, checkout_url, venda_aberta, imagem_path, gratuito').order('ordem').order('nome'),
    supabase.from('matriculas').select('produto_id').eq('aluno_id', alunoId).eq('status', 'ativa'),
  ]);
  const meus = new Set(((m ?? []) as { produto_id: string }[]).map((x) => x.produto_id));
  // planos de assinatura ficam na página /planos, não como cursos soltos (a não ser que o aluno já tenha)
  const produtos = ((p ?? []) as Produto[]).filter((x) => (x.venda_aberta && !x.slug.startsWith('plano-')) || meus.has(x.id));
  return { produtos, meus };
}

// link de compra: o checkout da Kiwify (ou a página da loja, se o link ainda não foi cadastrado)
export const linkCompra = (p: Produto | undefined | null) => p?.checkout_url || '/aluno/cursos';

// o produto que libera um tipo de conteúdo (de preferência do mesmo edital)
export function produtoQueLibera(produtos: Produto[], tipo: Produto['tipo'], edital?: string | null) {
  return produtos.find((p) => p.tipo === tipo && p.venda_aberta && (!edital || p.edital_id === edital))
    ?? produtos.find((p) => p.tipo === tipo && p.venda_aberta);
}

// Quadrados de simulados gerais (sem aula): o que abre, o que está com cadeado e para onde cada um leva
export type QuadroSimulado = { id: string; titulo: string; n: number; pode: boolean; href: string; externo: boolean; selo: string; preco: string | null; num: number };

export async function quadrosSimulados(supabase: SupabaseClient, alunoId: string, produtos: Produto[], limite?: number): Promise<QuadroSimulado[]> {
  let q = supabase.from('simulados').select('id, codigo, titulo, n_questoes, gratuito, ordem, edital_id').is('aula_id', null).eq('liberado', true).order('ordem').order('codigo');
  if (limite) q = q.limit(limite);
  const [{ data }, { data: env }] = await Promise.all([
    q, supabase.from('envios').select('simulado_id, acertos').eq('aluno_id', alunoId).eq('conta_evolucao', true),
  ]);
  type Sim = { id: string; titulo: string | null; n_questoes: number; gratuito: boolean; edital_id: string | null };
  const sims = (data ?? []) as Sim[];
  const feitos = new Map(((env ?? []) as { simulado_id: string; acertos: number }[]).map((e) => [e.simulado_id, e.acertos]));
  const abre = await Promise.all(sims.map((x) => supabase.rpc('pode_abrir_simulado', { p_simulado: x.id }).then((r) => r.data === true)));
  return sims.map((x, i) => {
    const pode = abre[i];
    const prod = produtoQueLibera(produtos, 'simulados', x.edital_id) ?? produtoQueLibera(produtos, 'curso', x.edital_id);
    const href = pode ? `/aluno/simulado/${x.id}` : linkCompra(prod);
    return {
      id: x.id, titulo: x.titulo ?? `Simulado ${i + 1}`, n: x.n_questoes, pode, href, externo: !pode && href.startsWith('http'), num: i + 1,
      selo: feitos.has(x.id) ? `Feito: ${feitos.get(x.id)}/${x.n_questoes}` : x.gratuito ? 'Grátis' : pode ? 'Liberado' : 'Bloqueado',
      preco: !pode ? prod?.preco ?? null : null,
    };
  });
}
