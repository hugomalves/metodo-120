import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Cabecalho } from '@/components/Cabecalho';
import styles from '../noticias/noticias.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Materiais grátis', description: 'PDFs gratuitos do Método 120 para você estudar agora.' };

type M = { id: string; titulo: string; descricao: string | null; edital_id: string | null };
type E = { id: string; slug: string; nome: string };

// nome curto da aba: "Detran MA · Assistente de Trânsito" -> "Detran MA"
const abaCurta = (nome: string) => nome.split('·')[0].trim();

export default async function Materiais({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba } = await searchParams;
  let todos: M[] = []; let logado = false; let editais: E[] = [];
  try {
    const supabase = await createClient();
    const [{ data: { user } }, { data }, { data: eds }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('materiais_gratuitos').select('id, titulo, descricao, edital_id').eq('publicado', true).order('ordem').order('criado_em', { ascending: false }),
      supabase.from('editais').select('id, slug, nome').eq('publicado', true).order('nome'),
    ]);
    logado = !!user; todos = (data ?? []) as M[]; editais = (eds ?? []) as E[];
  } catch { /* sem conexão */ }
  // uma aba por edital publicado (mesmo sem material ainda); "Todos" mostra tudo
  const atual = editais.find((e) => e.slug === aba) ?? null;
  const lista = atual ? todos.filter((m) => m.edital_id === atual.id) : todos;
  return (
    <div className={`tema-site ${styles.pagina}`}>
      <Cabecalho />
      <main className={styles.miolo}>
        <div className={styles.topo}>
          <span className="rotulo">Materiais grátis</span>
          <h1 className="display">Estude agora, sem pagar</h1>
          <p>PDFs gratuitos do Método 120. {logado ? 'Clique para baixar: o arquivo sai com o seu nome na marca d’água.' : 'Para baixar, crie a sua conta grátis: leva 1 minuto.'}</p>
        </div>
        {editais.length > 0 && (
          <nav aria-label="Materiais por concurso" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[{ slug: '', nome: 'Todos' }, ...editais].map((e) => {
              const ativa = (atual?.slug ?? '') === e.slug;
              return (
                <Link key={e.slug || 'todos'} href={e.slug ? `/materiais?aba=${e.slug}` : '/materiais'} aria-current={ativa ? 'page' : undefined}
                  style={{ padding: '9px 16px', fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', textDecoration: 'none',
                    border: '1px solid', borderColor: ativa ? 'var(--azul, #2f6bff)' : 'rgba(255,255,255,0.18)', background: ativa ? 'var(--azul, #2f6bff)' : 'transparent', color: '#fff' }}>
                  {e.slug ? abaCurta(e.nome) : 'Todos'}
                </Link>
              );
            })}
          </nav>
        )}
        {lista.length === 0 && <p className="suave">{atual ? `Os materiais grátis de ${abaCurta(atual.nome)} serão publicados em breve.` : 'Os materiais serão publicados em breve.'}</p>}
        <div className={styles.grade}>
          {lista.map((m) => (
            <article key={m.id} className={`${styles.quadro} ${styles.corte}`} style={{ minHeight: 0 }}>
              <span className="rotulo">PDF grátis</span>
              <h2 className="display" style={{ margin: 0, fontSize: 24, color: '#fff' }}>{m.titulo}</h2>
              {m.descricao && <p className={styles.desc} style={{ fontSize: 15 }}>{m.descricao}</p>}
              <a href={`/api/gratis/${m.id}`} target={logado ? '_blank' : undefined} rel="noopener" className={styles.preparar}>{logado ? 'Baixar PDF →' : 'Criar conta e baixar →'}</a>
            </article>
          ))}
        </div>
        <p className="suave" style={{ fontSize: 14 }}>Quer o plano completo? <Link href="/loja">Veja os cursos</Link>.</p>
      </main>
    </div>
  );
}
