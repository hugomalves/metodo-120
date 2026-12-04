import Link from 'next/link';
import { Marca } from '@/components/Marca';
import { createClient } from '@/lib/supabase/server';
import { REDES } from '@/lib/marca';
import { PAGINA_DO_EDITAL } from '@/lib/loja';

type Edital = { id: string; slug: string; nome: string; situacao: string; data_prova: string | null };
type Destaque = { edital?: string; oferta?: string };

// o painel (Produtos e loja > Destaques do site) escolhe o edital da faixa azul e para onde vai o botão "Oferta"
async function dadosDoTopo(): Promise<{ editais: Edital[]; oferta: string; logado: boolean; destaque: Destaque }> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const [{ data }, { data: prods }, { data: cfg }] = await Promise.all([
      supabase.from('editais').select('id, slug, nome, situacao, data_prova').eq('publicado', true).order('data_prova', { nullsFirst: false }),
      supabase.from('produtos').select('slug, destaque, ordem').eq('venda_aberta', true).eq('tipo', 'curso').not('slug', 'like', 'plano-%').order('ordem'),
      supabase.from('configuracoes').select('valor').eq('chave', 'vitrine_destaque').maybeSingle(),
    ]);
    const lista = (prods ?? []) as { slug: string; destaque: boolean }[];
    const destaque = ((cfg as { valor?: Destaque } | null)?.valor ?? {}) as Destaque;
    // a oferta é a escolhida no painel; sem escolha, o curso em destaque à venda (ex.: Reta Final); sem destaque, a loja
    const cursoDestaque = lista.find((p) => p.destaque) ?? null;
    const escolhida = typeof destaque.oferta === 'string' && /^\/[a-z0-9/_-]*$/i.test(destaque.oferta) ? destaque.oferta : null;
    return { editais: (data ?? []) as Edital[], oferta: escolhida ?? (cursoDestaque ? `/curso/${cursoDestaque.slug}` : '/loja'), logado: !!user, destaque };
  } catch {
    return { editais: [], oferta: '/loja', logado: false, destaque: {} };
  }
}

const ICONE: Record<string, string> = {
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01',
  youtube: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z',
  whatsapp: 'M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 8.5c0 3 2.5 6.5 6 7l1.2-1.6-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z',
};

// Cabeçalho das páginas abertas: faixa de aviso + uma barra só, com
// logo · abas (Loja, Editais, Notícias, Planos, Oferta) · Entrar e Garantir vaga.
// No celular, as abas descem para uma segunda linha que rola para o lado; Entrar e Garantir vaga ficam sempre à vista.
export async function Cabecalho() {
  const { editais, oferta, logado, destaque } = await dadosDoTopo();
  // faixa azul: o edital escolhido no painel; sem escolha, o primeiro edital aberto
  const faixa = editais.find((e) => e.slug === destaque.edital) ?? editais.find((e) => e.situacao === 'aberto');
  const faixaRotulo = faixa?.situacao === 'aberto' ? 'Edital aberto:' : faixa?.situacao === 'previsto' ? 'Concurso previsto:' : 'Concurso:';
  const faixaLink = destaque.edital && faixa?.slug === destaque.edital ? oferta : '/#editais';
  const redes = Object.entries(REDES).filter(([, url]) => url);
  const dataBr = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR');

  const abas = (
    <nav className="cab-abas" aria-label="Menu principal">
      <Link href="/loja">Loja</Link>
      <details className="cab-drop">
        <summary>Editais</summary>
        <div className="cab-drop-lista">
          {editais.map((e) => (
            <Link key={e.id} href={PAGINA_DO_EDITAL[e.slug] ?? '/#editais'}>{e.nome}<small>{e.situacao === 'aberto' ? 'Edital aberto' : e.situacao === 'previsto' ? 'Previsto' : 'Encerrado'}</small></Link>
          ))}
          <Link href="/#editais" className="cab-drop-todos">Ver todos os editais</Link>
        </div>
      </details>
      <Link href="/materiais">Materiais grátis</Link>
      <Link href="/noticias">Notícias</Link>
      <Link href="/planos">Planos</Link>
      <Link href={oferta} className="cab-oferta">Oferta</Link>
    </nav>
  );

  return (
    <header className="cab">
      {faixa && (
        <Link href={faixaLink} className="cab-aviso">
          <b>{faixaRotulo}</b> {faixa.nome}{faixa.data_prova ? ` · prova em ${dataBr(faixa.data_prova)}` : ''} <span>{faixa.situacao === 'aberto' ? 'Treinar agora →' : 'Saia na frente →'}</span>
        </Link>
      )}
      <div className="cab-barra">
        <div className="container cab-linha">
          <Marca tamanho={30} />
          <div className="cab-abas-largo">{abas}</div>
          {redes.length > 0 && (
            <span className="cab-redes">
              {redes.map(([nome, url]) => (
                <a key={nome} href={url} target="_blank" rel="noopener" aria-label={nome}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONE[nome]} /></svg>
                </a>
              ))}
            </span>
          )}
          <div className="cab-conta">
            <Link href={logado ? '/aluno' : '/entrar'} className="cab-entrar">{logado ? 'Minha área' : 'Login'}</Link>
            <Link href={oferta} className="cab-garantir">Garantir vaga</Link>
          </div>
        </div>
        <div className="cab-abas-estreito">{abas}</div>
      </div>
    </header>
  );
}
