import { createClient } from '@/lib/supabase/server';
import { Caminho, PAINEL_PROFESSOR } from '@/components/Caminho';
import { salvarProdutoLoja, salvarDestaques } from '../actions';
import { FormAcao } from '../FormAcao';
import { CampoImagemProduto } from './CampoImagemProduto';
import { CampoPdfProduto } from './CampoPdfProduto';
import { ArquivosProduto } from './ArquivosProduto';
import { urlImagemProduto } from '@/lib/loja';
import styles from '../professor.module.css';

export const metadata = { title: 'Produtos e loja · Painel do professor' };

type P = {
  id: string; slug: string; nome: string; tipo: string; descricao: string | null; preco: string | null; beneficios: string[]; edital_id: string | null;
  destaque: boolean; selo: string | null; ordem: number; checkout_url: string | null; kiwify_product_id: string | null; venda_aberta: boolean; acesso_ate: string | null; imagem_path: string | null;
  carreira?: string | null; dias_acesso?: number | null; gratuito?: boolean; libera_produto_id?: string | null;
};
const TIPOS: Record<string, string> = { curso: 'Curso em PDF (libera as aulas, os minissimulados e os simulados do edital)', simulados: 'Pacote de simulados', mentoria: 'Mentoria individual', banco: 'Banco de questões completo' };

type Opcao = { id: string; nome: string };
function Form({ p, editais, pdf, cursos = [], todos = [], noCombo = [] }: { p?: P; editais: Opcao[]; pdf?: string | null; cursos?: Opcao[]; todos?: Opcao[]; noCombo?: string[] }) {
  const id = p?.id ?? 'novo';
  return (
    <FormAcao key={p ? JSON.stringify(p) + (pdf ?? '') : 'novo'} acao={salvarProdutoLoja} botao={p ? 'Salvar' : 'Criar produto'}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className={styles.campos}>
        <div className="campo" style={{ gridColumn: 'span 2' }}><label htmlFor={`pn-${id}`}>Nome</label><input id={`pn-${id}`} name="nome" required defaultValue={p?.nome} placeholder="Reta Final PM PE 2026" /></div>
        <div className="campo">
          <label htmlFor={`pt-${id}`}>Tipo</label>
          <select id={`pt-${id}`} name="tipo" defaultValue={p?.tipo ?? 'curso'}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div className="campo">
          <label htmlFor={`pe-${id}`}>Edital</label>
          <select id={`pe-${id}`} name="edital_id" defaultValue={p?.edital_id ?? ''}><option value="">Nenhum (vale para todos)</option>{editais.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        </div>
        <div className="campo">
          <label htmlFor={`pc-${id}`}>Carreira (aba Notícias)</label>
          <select id={`pc-${id}`} name="carreira" defaultValue={p?.carreira ?? ''}><option value="">Nenhuma</option><option value="federais">Polícias Federais</option><option value="civis">Polícias Civis e Penais</option><option value="militares">Polícia Militar</option><option value="guardas">Guardas Municipais</option><option value="estaduais">Concursos Estaduais</option></select>
        </div>
        <div className="campo"><label htmlFor={`pp-${id}`}>Preço (como aparece)</label><input id={`pp-${id}`} name="preco" defaultValue={p?.preco ?? ''} placeholder="R$ 197 ou 12x de R$ 19,70" /></div>
        <div className="campo"><label htmlFor={`ps-${id}`}>Selo (opcional)</label><input id={`ps-${id}`} name="selo" maxLength={30} defaultValue={p?.selo ?? ''} placeholder="Reta final" /></div>
        <div className="campo"><label htmlFor={`po-${id}`}>Ordem</label><input id={`po-${id}`} name="ordem" type="number" min={0} max={99} defaultValue={p?.ordem ?? 1} /></div>
        <div className="campo"><label htmlFor={`pa-${id}`}>Acesso até (vazio = sem prazo)</label><input id={`pa-${id}`} name="acesso_ate" type="date" defaultValue={p?.acesso_ate ?? ''} /></div>
        <div className="campo"><label htmlFor={`pda-${id}`}>Dias de acesso por compra (planos: 365)</label><input id={`pda-${id}`} name="dias_acesso" type="number" min={1} max={3650} defaultValue={p?.dias_acesso ?? ''} placeholder="vazio = sem prazo" /></div>
        <div className="campo" style={{ gridColumn: 'span 2' }}>
          <label htmlFor={`plp-${id}`}>Plano Básico: libera o PDF de qual extensivo?</label>
          <select id={`plp-${id}`} name="libera_produto_id" defaultValue={p?.libera_produto_id ?? ''}>
            <option value="">Nenhum (não é plano Básico)</option>
            {cursos.filter((c) => c.id !== p?.id).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
      </div>
      <fieldset className="campo" style={{ border: '1px solid var(--linha)', padding: '10px 12px', margin: 0 }}>
        <legend style={{ padding: '0 6px' }}>Combo: quem compra este produto recebe também (marque os produtos de dentro do combo; deixe tudo desmarcado se não for combo)</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 18px' }}>
          {todos.filter((x) => x.id !== p?.id).map((x) => (
            <label key={x.id} className={styles.check} style={{ margin: 0 }}><input type="checkbox" name="combo_itens" value={x.id} defaultChecked={noCombo.includes(x.id)} /> {x.nome}</label>
          ))}
        </div>
      </fieldset>
      <CampoImagemProduto id={id} url={urlImagemProduto(p?.imagem_path)} temImagem={Boolean(p?.imagem_path)} />
      <CampoPdfProduto id={id} atual={pdf ?? null} />
      <div className="campo"><label htmlFor={`pd-${id}`}>Descrição curta (até 600 caracteres)</label><textarea id={`pd-${id}`} name="descricao" rows={2} maxLength={600} defaultValue={p?.descricao ?? ''} /></div>
      <div className="campo"><label htmlFor={`pb-${id}`}>O que está incluído (um item por linha)</label><textarea id={`pb-${id}`} name="beneficios" rows={4} defaultValue={(p?.beneficios ?? []).join('\n')} placeholder={'Aulas em PDF de todas as disciplinas\nMinissimulado por aula com gabarito comentado\n4 simulados completos no padrão AOCP'} /></div>
      <div className={styles.campos}>
        <div className="campo" style={{ gridColumn: 'span 2' }}><label htmlFor={`pc-${id}`}>Link de compra (checkout da Kiwify)</label><input id={`pc-${id}`} name="checkout_url" type="url" defaultValue={p?.checkout_url ?? ''} placeholder="https://pay.kiwify.com.br/..." /></div>
        <div className="campo"><label htmlFor={`pk-${id}`}>ID do produto na Kiwify</label><input id={`pk-${id}`} name="kiwify_product_id" defaultValue={p?.kiwify_product_id ?? ''} className="mono" /></div>
      </div>
      <label className={styles.check}><input type="checkbox" name="venda_aberta" defaultChecked={p?.venda_aberta ?? true} /> À venda (aparece para os alunos e na vitrine)</label>
      <label className={styles.check}><input type="checkbox" name="gratuito" defaultChecked={p?.gratuito ?? false} /> Gratuito por enquanto: libera para todos os alunos (os atuais e os novos). Desmarque para encerrar; quem comprou continua com acesso.</label>
      <label className={styles.check}><input type="checkbox" name="destaque" defaultChecked={p?.destaque ?? false} /> Destaque: quadrado vermelho no edital da vitrine e no início do aluno (use para a Reta Final)</label>
    </FormAcao>
  );
}

export default async function Produtos() {
  const supabase = await createClient();
  const [{ data }, { data: eds }, { data: pdfsRaw }, { data: arqsRaw }, { data: edsPub }, { data: cfg }, { data: combosRaw }] = await Promise.all([
    supabase.from('produtos').select('*').order('ordem').order('nome'),
    supabase.from('editais').select('id, nome').order('nome'),
    supabase.from('produto_pdfs').select('produto_id, nome_arquivo'),
    supabase.from('produto_arquivos').select('id, produto_id, titulo').order('ordem'),
    supabase.from('editais').select('slug, nome, situacao').eq('publicado', true).order('nome'),
    supabase.from('configuracoes').select('valor').eq('chave', 'vitrine_destaque').maybeSingle(),
    supabase.from('combo_itens').select('combo_id, produto_id'),
  ]);
  const itensDoCombo = new Map<string, string[]>();
  for (const c of (combosRaw ?? []) as { combo_id: string; produto_id: string }[]) itensDoCombo.set(c.combo_id, [...(itensDoCombo.get(c.combo_id) ?? []), c.produto_id]);
  const destaque = ((cfg as { valor?: { edital?: string; oferta?: string } } | null)?.valor ?? {});
  const editaisPublicados = (edsPub ?? []) as { slug: string; nome: string; situacao: string }[];
  const arquivosPorProduto = new Map<string, { id: string; titulo: string }[]>();
  for (const a of (arqsRaw ?? []) as { id: string; produto_id: string; titulo: string }[]) arquivosPorProduto.set(a.produto_id, [...(arquivosPorProduto.get(a.produto_id) ?? []), { id: a.id, titulo: a.titulo }]);
  const pdfs = new Map(((pdfsRaw ?? []) as { produto_id: string; nome_arquivo: string | null }[]).map((x) => [x.produto_id, x.nome_arquivo ?? 'arquivo enviado']));
  const produtos = (data ?? []) as P[];
  const editais = (eds ?? []) as { id: string; nome: string }[];
  const cursos = produtos.filter((x) => x.tipo === 'curso' && !x.slug.startsWith('plano-')).map((x) => ({ id: x.id, nome: x.nome }));
  const todos = produtos.filter((x) => !x.slug.startsWith('plano-')).map((x) => ({ id: x.id, nome: x.nome }));
  return (
    <>
      <Caminho passos={[PAINEL_PROFESSOR, { rotulo: 'Produtos e loja' }]} />
      <h1 className={`display ${styles.titulo}`}>Produtos e loja</h1>
      <p className="suave" style={{ margin: 0, maxWidth: '72ch' }}>
        Tudo o que é vendido no site. O aluno vê os produtos à venda nas páginas Cursos em PDF, Simulados e Mentoria; o que ele compra abre, o resto aparece com cadeado e leva direto para o link de compra.
        A compra aprovada na Kiwify libera o acesso sozinha (precisa do ID do produto na Kiwify).
      </p>
      <section className={`cartao ${styles.bloco}`} aria-labelledby="destaques">
        <h2 id="destaques" className="display">Destaques do site</h2>
        <p className="suave" style={{ margin: 0 }}>A faixa azul no topo de todas as páginas e o botão <b>Oferta</b> do menu.</p>
        <FormAcao acao={salvarDestaques} botao="Salvar destaques">
          <div className="campo">
            <label htmlFor="dst-edital">Edital da faixa azul</label>
            <select id="dst-edital" name="edital" defaultValue={destaque.edital ?? ''}>
              <option value="">Automático (o primeiro edital aberto)</option>
              {editaisPublicados.map((e) => <option key={e.slug} value={e.slug}>{e.nome} · {e.situacao}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="dst-oferta">Oferta do momento (botão Oferta, Garantir vaga e clique na faixa azul)</label>
            <select id="dst-oferta" name="oferta" defaultValue={destaque.oferta ?? ''}>
              <option value="">Automático (o curso marcado como destaque)</option>
              <option value="/detran-ma">Página do Detran MA (Assistente, Analista e combo)</option>
              <option value="/detran-ma#combo">Página do Detran MA, direto no combo das 2 apostilas</option>
              <option value="/loja">Loja</option>
              {produtos.filter((x) => x.venda_aberta && !x.slug.startsWith('plano-')).map((x) => <option key={x.id} value={`/curso/${x.slug}`}>{x.nome}</option>)}
            </select>
          </div>
        </FormAcao>
      </section>
      <section className={`cartao ${styles.bloco}`} style={{ borderColor: 'var(--azul)' }} aria-labelledby="novo">
        <h2 id="novo" className="display">Novo produto</h2>
        <Form editais={editais} cursos={cursos} todos={todos} />
      </section>
      {produtos.map((p) => (
        <details key={p.id} className={`cartao ${styles.bloco}`}>
          <summary style={{ cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className={`${styles.chip} ${p.venda_aberta ? styles.chipOk : styles.chipNeutro}`}>{p.venda_aberta ? 'À venda' : 'Fechado'}</span>
            <b>{p.nome}</b><span className="suave">· {itensDoCombo.has(p.id) ? `Combo de ${itensDoCombo.get(p.id)!.length} produtos` : TIPOS[p.tipo]?.split(' (')[0] ?? p.tipo}{p.preco ? ` · ${p.preco}` : ''}{p.destaque ? ' · destaque' : ''}{arquivosPorProduto.get(p.id)?.length ? ` · ${arquivosPorProduto.get(p.id)!.length} PDFs` : ''}</span>
          </summary>
          <div style={{ paddingTop: 12 }}><Form p={p} editais={editais} pdf={pdfs.get(p.id) ?? null} cursos={cursos} todos={todos} noCombo={itensDoCombo.get(p.id) ?? []} /></div>
          <ArquivosProduto produtoId={p.id} arquivos={arquivosPorProduto.get(p.id) ?? []} />
        </details>
      ))}
    </>
  );
}
