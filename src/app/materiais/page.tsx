import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Cabecalho } from '@/components/Cabecalho';
import { CartaoProduto } from '@/components/CartaoProduto';
import { PAGINA_DO_EDITAL, type Produto } from '@/lib/loja';
import styles from '../noticias/noticias.module.css';
import m from './materiais.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Materiais grátis', description: 'PDFs gratuitos do Método 120 para você estudar agora, separados por concurso.' };

type M = { id: string; titulo: string; descricao: string | null; edital_id: string | null };
type E = { id: string; slug: string; nome: string };
type Bloco = { chave: string; nome: string; slug: string | null; materiais: M[]; produtos: Produto[] };

// nome curto da aba: "Detran MA · Assistente de Trânsito" -> "Detran MA"
const abaCurta = (nome: string) => nome.split('·')[0].trim();
// dois cargos do mesmo órgão: "Detran MA · Assistente" e "Detran MA · Analista"
const abaComCargo = (nome: string) => { const [orgao, cargo] = nome.split('·').map((x) => x.trim()); return cargo ? `${orgao} · ${cargo.split(' ')[0]}` : orgao; };
// página própria de um concurso, quando existe

// Materiais grátis, um concurso embaixo do outro: para cada concurso, primeiro os PDFs grátis e
// logo abaixo os cursos e materiais à venda daquele concurso. A aba "Todos" mostra todos os concursos;
// a aba de um concurso mostra só ele.
export default async function Materiais({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba } = await searchParams;
  let todos: M[] = []; let logado = false; let editais: E[] = []; let produtos: Produto[] = []; let destaque = ''; let extras: { produto_id: string; edital_id: string }[] = [];
  try {
    const supabase = await createClient();
    const [{ data: { user } }, { data }, { data: eds }, { data: ps }, { data: cfg }, { data: pes }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('materiais_gratuitos').select('id, titulo, descricao, edital_id').eq('publicado', true).order('ordem').order('criado_em', { ascending: false }),
      supabase.from('editais').select('id, slug, nome').eq('publicado', true).order('nome'),
      supabase.from('produtos').select('id, slug, nome, tipo, descricao, preco, beneficios, edital_id, destaque, selo, ordem, checkout_url, venda_aberta, imagem_path, gratuito')
        .eq('venda_aberta', true).not('slug', 'like', 'plano-%').order('ordem').order('nome'),
      supabase.from('configuracoes').select('valor').eq('chave', 'vitrine_destaque').maybeSingle(),
      // produtos ligados a mais de um edital (ex.: o combo das 2 apostilas do Detran MA aparece nos dois cargos)
      supabase.from('produto_editais').select('produto_id, edital_id'),
    ]);
    extras = (pes ?? []) as { produto_id: string; edital_id: string }[];
    logado = !!user; todos = (data ?? []) as M[]; editais = (eds ?? []) as E[]; produtos = (ps ?? []) as Produto[];
    destaque = String((cfg as { valor?: { edital?: string } } | null)?.valor?.edital ?? '');
  } catch { /* sem conexão */ }

  // o concurso em destaque (o da faixa azul) vem primeiro
  const ordenados = [...editais].sort((a, b) => Number(b.slug === destaque) - Number(a.slug === destaque));
  const blocos: Bloco[] = ordenados.map((e) => ({
    chave: e.slug, nome: editais.filter((x) => abaCurta(x.nome) === abaCurta(e.nome)).length > 1 ? abaComCargo(e.nome) : abaCurta(e.nome), slug: e.slug,
    materiais: todos.filter((x) => x.edital_id === e.id),
    produtos: produtos.filter((p) => p.edital_id === e.id || extras.some((x) => x.produto_id === p.id && x.edital_id === e.id)).sort((a, b) => Number(b.destaque) - Number(a.destaque) || a.ordem - b.ordem),
  }));
  const semConcurso = todos.filter((x) => !x.edital_id || !editais.some((e) => e.id === x.edital_id));
  if (semConcurso.length) blocos.push({ chave: 'outros', nome: 'Outros materiais', slug: null, materiais: semConcurso, produtos: [] });

  const atual = editais.find((e) => e.slug === aba) ?? null;
  const visiveis = atual ? blocos.filter((b) => b.slug === atual.slug) : blocos;

  return (
    <div className={`tema-site ${styles.pagina}`}>
      <Cabecalho />
      <main className={styles.miolo}>
        <div className={styles.topo}>
          <span className="rotulo">Materiais grátis</span>
          <h1 className="display">Estude agora, sem pagar</h1>
          <p>PDFs gratuitos do Método 120, separados por concurso. {logado ? 'Clique para baixar: o arquivo sai com o seu nome na marca d’água.' : 'Para baixar, crie a sua conta grátis: leva 1 minuto.'}</p>
        </div>

        {editais.length > 0 && (
          <nav aria-label="Materiais por concurso" className={m.abas}>
            {[{ slug: '', nome: 'Todos' }, ...ordenados].map((e) => {
              const ativa = (atual?.slug ?? '') === e.slug;
              return (
                <Link key={e.slug || 'todos'} href={e.slug ? `/materiais?aba=${e.slug}` : '/materiais'} aria-current={ativa ? 'page' : undefined} className={m.aba}>
                  {e.slug ? abaCurta(e.nome) : 'Todos'}
                </Link>
              );
            })}
          </nav>
        )}

        {visiveis.map((b) => (
          <section key={b.chave} className={m.bloco} aria-labelledby={`conc-${b.chave}`}>
            <h2 id={`conc-${b.chave}`} className={`display ${m.concurso}`}>{b.nome}</h2>

            <div className={m.faixa}><span>Materiais gratuitos</span></div>
            {b.materiais.length === 0 ? (
              <p className="suave" style={{ margin: 0 }}>Os materiais grátis de {b.nome} serão publicados em breve.</p>
            ) : (
              <ul className={m.lista}>
                {b.materiais.map((x) => (
                  <li key={x.id} className={m.item}>
                    <div>
                      <span className="rotulo">PDF grátis</span>
                      <h3 className="display">{x.titulo}</h3>
                      {x.descricao && <p>{x.descricao}</p>}
                    </div>
                    <a href={`/api/gratis/${x.id}`} target={logado ? '_blank' : undefined} rel="noopener" className={m.baixar}>{logado ? 'Baixar PDF →' : 'Criar conta e baixar →'}</a>
                  </li>
                ))}
              </ul>
            )}

            {b.slug && (
              <>
                <div className={m.faixa}><span>Cursos e materiais para a sua aprovação</span></div>
                {b.produtos.length === 0 ? (
                  <p className="suave" style={{ margin: 0 }}>Os cursos e materiais de {b.nome} abrem em breve. <Link href="/loja">Veja a loja</Link>.</p>
                ) : (
                  <>
                    <div className="loja-grade">{b.produtos.map((p) => <CartaoProduto key={p.id} p={p} meu={false} />)}</div>
                    {PAGINA_DO_EDITAL[b.slug] && <Link href={PAGINA_DO_EDITAL[b.slug]} className={m.baixar}>Ver tudo sobre {b.nome} →</Link>}
                  </>
                )}
              </>
            )}
          </section>
        ))}

        {visiveis.length === 0 && <p className="suave">Os materiais serão publicados em breve.</p>}
        <p className="suave" style={{ fontSize: 14 }}>Quer o plano completo? <Link href="/loja">Veja todos os cursos</Link>.</p>
      </main>
    </div>
  );
}
