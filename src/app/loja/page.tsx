import { Fragment } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Cabecalho } from '@/components/Cabecalho';
import { CartaoProduto } from '@/components/CartaoProduto';
import { PAGINA_DO_EDITAL, type Produto } from '@/lib/loja';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Loja', description: 'Cursos em PDF, simulados e mentoria do Método 120.' };

const GRUPOS: { tipo: Produto['tipo']; titulo: string; texto: string }[] = [
  { tipo: 'curso', titulo: 'Cursos em PDF', texto: 'Aulas em PDF com questões, minissimulado em cada aula, revisões e simulados, dentro do plano de 2 horas por dia.' },
  { tipo: 'simulados', titulo: 'Simulados', texto: 'Provas completas no padrão da banca, com cartão-resposta e gabarito comentado.' },
  { tipo: 'mentoria', titulo: 'Mentoria individual', texto: 'Acompanhamento individual para você cumprir o plano até o dia da prova.' },
  { tipo: 'banco', titulo: 'Banco de questões', texto: 'Questões sem limite por dia, listas maiores e impressão.' },
];

// Loja aberta a todos: os produtos à venda, por tipo (o destaque, como a Reta Final, vem primeiro)
type ProdutoLoja = Produto & { carreira: string | null };
type EditalLoja = { id: string; slug: string; nome: string };

// cargos do mesmo concurso ficam numa seção só (ex.: Assistente e Analista de Trânsito do Detran MA, e o combo dos dois)
const CONCURSO_DO_EDITAL: Record<string, { chave: string; titulo: string }> = {
  'detran-ma-assistente-transito': { chave: 'detran-ma', titulo: 'Detran MA · Assistente e Analista de Trânsito' },
  'detran-ma-analista-transito': { chave: 'detran-ma', titulo: 'Detran MA · Assistente e Analista de Trânsito' },
};

export default async function Loja() {
  let produtos: ProdutoLoja[] = []; let editais: EditalLoja[] = [];
  try {
    const supabase = await createClient();
    const [{ data }, { data: eds }] = await Promise.all([
      supabase.from('produtos')
        .select('id, slug, nome, tipo, descricao, preco, beneficios, edital_id, destaque, selo, ordem, checkout_url, venda_aberta, imagem_path, gratuito, carreira')
        .eq('venda_aberta', true).not('slug', 'like', 'plano-%').order('ordem').order('nome'),
      supabase.from('editais').select('id, slug, nome').eq('publicado', true),
    ]);
    produtos = (data ?? []) as ProdutoLoja[]; editais = (eds ?? []) as EditalLoja[];
  } catch { /* sem conexão: mostra a loja vazia */ }

  // Concursos Estaduais (ex.: Detran MA): os materiais de cada concurso ficam juntos, numa seção própria
  const estaduais = produtos.filter((p) => p.carreira === 'estaduais');
  const gerais = produtos.filter((p) => p.carreira !== 'estaduais');
  const porConcurso = new Map<string, { titulo: string; pagina: string | null; lista: ProdutoLoja[] }>();
  for (const p of estaduais) {
    const e = editais.find((x) => x.id === p.edital_id);
    const grupo = e ? CONCURSO_DO_EDITAL[e.slug] : undefined;
    const chave = grupo?.chave ?? p.edital_id ?? 'sem-edital';
    const atual = porConcurso.get(chave) ?? { titulo: grupo?.titulo ?? e?.nome ?? 'Concursos Estaduais', pagina: e ? PAGINA_DO_EDITAL[e.slug] ?? null : null, lista: [] };
    atual.lista.push(p);
    porConcurso.set(chave, atual);
  }
  const secoesConcurso = Array.from(porConcurso.entries()).map(([id, c]) => ({ id, ...c, lista: c.lista.sort((a, b) => a.ordem - b.ordem) }));
  const concursos = secoesConcurso.map((c) => (
    <section key={c.id} aria-labelledby={`loja-concurso-${c.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <span className="rotulo">Concursos Estaduais</span>
        <h2 id={`loja-concurso-${c.id}`} className="display" style={{ margin: '4px 0 0', fontSize: 28, color: 'var(--navy)' }}>{c.titulo}</h2>
        <p className="suave" style={{ margin: '4px 0 0' }}>
          Apostila, simulados e questões no padrão da banca para você montar o seu kit.
          {c.pagina && <> <Link href={c.pagina}>Ver tudo sobre este concurso →</Link></>}
        </p>
      </div>
      <div className="loja-grade">{c.lista.map((p) => <CartaoProduto key={p.id} p={p} meu={false} />)}</div>
    </section>
  ));

  return (
    <div className="tema-site">
      <Cabecalho />
      <main className="container" style={{ display: 'flex', flexDirection: 'column', gap: 40, paddingTop: 36, paddingBottom: 72 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 760 }}>
          <span className="rotulo">Loja Método 120</span>
          <h1 className="display" style={{ margin: 0, fontSize: 'clamp(30px, 4vw, 46px)', color: 'var(--navy)' }}>Escolha o seu caminho até a aprovação</h1>
          <p className="suave" style={{ margin: 0, fontSize: 18 }}>Clique em um produto para ver tudo o que ele inclui. Ainda está decidindo? <Link href="/entrar?modo=criar">Crie a sua conta grátis</Link> e treine com o banco de questões.</p>
        </div>
        {produtos.length === 0 && <p className="suave">Os produtos serão publicados em breve.</p>}
        {GRUPOS.map((g, i) => {
          const lista = gerais.filter((p) => p.tipo === g.tipo).sort((a, b) => Number(b.destaque) - Number(a.destaque) || a.ordem - b.ordem);
          if (!lista.length) return i === 0 ? concursos : null;
          return (
            <Fragment key={g.tipo}>
            <section aria-labelledby={`loja-${g.tipo}`} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h2 id={`loja-${g.tipo}`} className="display" style={{ margin: 0, fontSize: 28, color: 'var(--navy)' }}>{g.titulo}</h2>
                <p className="suave" style={{ margin: '4px 0 0' }}>{g.texto}</p>
              </div>
              <div className="loja-grade">{lista.map((p) => <CartaoProduto key={p.id} p={p} meu={false} />)}</div>
            </section>
            {i === 0 && concursos}
            </Fragment>
          );
        })}
      </main>
    </div>
  );
}
