import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Cabecalho } from '@/components/Cabecalho';
import { CAPAS_DO_SITE, partesPreco } from '@/lib/loja';
import s from './detran.module.css';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Detran MA · Assistente e Analista de Trânsito',
  description: 'Apostilas Bizuradas, combo das 2 apostilas, simulados comentados e questões no padrão da banca para os concursos de Assistente e Analista de Trânsito do Detran MA.',
};

// Página do concurso do Detran MA (a "oferta do momento"): os dois cargos e todos os materiais juntos, para montar o kit.
// Os produtos vêm do painel (Produtos e loja) e só aparecem quando estão marcados "À venda".
const EDITAL = 'detran-ma-assistente-transito';
const EDITAL_ANALISTA = 'detran-ma-analista-transito';
const COMBO = 'combo-apostilas-detran-ma';
const APOSTILA = 'apostila-bizurada-detran-ma';
const APOSTILA_ANALISTA = 'apostila-bizurada-detran-ma-analista';
const ASSISTENTE = [APOSTILA, 'simulados-detran-ma', 'caderno-500-questoes-detran-ma', 'historia-maranhao-detran-ma'];
const ANALISTA = [APOSTILA_ANALISTA];
const ORDEM = [COMBO, ...ASSISTENTE, ...ANALISTA];
const SELO: Record<string, string> = {
  [APOSTILA]: 'Mais completo',
  'simulados-detran-ma': 'Treino de prova',
  'caderno-500-questoes-detran-ma': 'Questões',
  'historia-maranhao-detran-ma': 'Conteúdo local',
  [APOSTILA_ANALISTA]: 'Nível superior',
};

type P = { id: string; slug: string; nome: string; preco: string | null; beneficios: string[] | null; checkout_url: string | null; edital_id: string | null };
type E = { id: string; slug: string; nome: string; situacao: string; data_prova: string | null; banca: string | null };

const valor = (preco: string | null) => {
  const m = (preco ?? '').match(/(\d{1,3}(?:\.\d{3})*,\d{2})/);
  return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : 0;
};
const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dataBr = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR');
// "Apostila Bizurada Detran MA · Assistente de Trânsito" -> "Apostila Bizurada"
const nomeCurto = (nome: string) => nome.split('·')[0].replace(/detran[\s-]*ma/i, '').trim();

const PERGUNTAS = [
  { q: 'Posso fazer as duas provas?', a: 'Pelo edital, dá para se inscrever em até dois cargos, um de nível médio e um de nível superior, porque as provas são em turnos diferentes: Assistente de Trânsito de manhã e Analista de Trânsito à tarde. O Analista exige nível superior. Confira as regras no edital oficial da FCC.' },
  { q: 'Como recebo o material?', a: 'Assim que o pagamento é aprovado, o acesso é liberado na sua área do aluno, no site do Método 120. Use o mesmo e-mail da compra para criar a sua conta (ou entrar, se já tiver).' },
  { q: 'O que vem no combo?', a: 'As duas Apostilas Bizuradas: a de Assistente de Trânsito e a de Analista de Trânsito. As duas aparecem na sua área do aluno, em Cursos em PDF, logo depois da compra.' },
  { q: 'O PDF tem marca d’água?', a: 'Sim. O PDF sai com o seu nome, CPF e telefone em todas as páginas. Isso protege o material e o seu acesso.' },
  { q: 'Preciso comprar tudo?', a: 'Não. Cada material é vendido separado. A apostila do seu cargo é a base do estudo; os simulados, o caderno e as questões de História do Maranhão servem para treinar.' },
  { q: 'Como é o pagamento?', a: 'O pagamento é feito pela Kiwify, com cartão, Pix ou boleto.' },
];

export default async function DetranMa() {
  let produtos: P[] = []; let editais: E[] = []; let logado = false;
  try {
    const supabase = await createClient();
    const [{ data: { user } }, { data: ps }, { data: es }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('produtos').select('id, slug, nome, preco, beneficios, checkout_url, edital_id').in('slug', ORDEM).eq('venda_aberta', true),
      supabase.from('editais').select('id, slug, nome, situacao, data_prova, banca').in('slug', [EDITAL, EDITAL_ANALISTA]),
    ]);
    logado = !!user;
    produtos = ((ps ?? []) as P[]).sort((a, b) => ORDEM.indexOf(a.slug) - ORDEM.indexOf(b.slug));
    editais = (es ?? []) as E[];
  } catch { /* sem conexão: a página aparece sem os produtos */ }

  const edital = editais.find((e) => e.slug === EDITAL) ?? null;
  const temAnalista = editais.some((e) => e.slug === EDITAL_ANALISTA);
  const combo = produtos.find((p) => p.slug === COMBO);
  const apostila = produtos.find((p) => p.slug === APOSTILA);
  const doAssistente = produtos.filter((p) => ASSISTENTE.includes(p.slug));
  const doAnalista = produtos.filter((p) => ANALISTA.includes(p.slug));
  const totalAssistente = doAssistente.reduce((t, p) => t + valor(p.preco), 0);
  // "de R$ 55,80 por R$ 49,90": soma das 2 apostilas separadas (só quando as duas estão à venda)
  const apostilas = produtos.filter((p) => p.slug === APOSTILA || p.slug === APOSTILA_ANALISTA);
  const separadas = apostilas.length === 2 ? apostilas.reduce((t, p) => t + valor(p.preco), 0) : 0;
  const economia = combo && separadas > valor(combo.preco) ? separadas - valor(combo.preco) : 0;

  const sobreEdital = edital?.situacao === 'aberto'
    ? { q: 'O edital já saiu?', a: `Sim. Os cargos de Assistente de Trânsito (nível médio) e Analista de Trânsito (nível superior) estão no Concurso Unificado do Maranhão, com banca ${edital.banca ?? 'FCC'}${edital.data_prova ? ` e prova objetiva em ${dataBr(edital.data_prova)}` : ''}. Confira sempre as datas no edital oficial da banca.` }
    : { q: 'O edital já saiu?', a: 'Ainda não: o concurso está previsto. O conteúdo segue o último edital do cargo e as matérias que costumam cair.' };
  const situacao = edital?.situacao === 'aberto' ? 'Edital aberto' : edital?.situacao === 'encerrado' ? 'Encerrado' : 'Previsto';
  // logado passa pela página do site que explica o pagamento; sem login, vai direto para a Kiwify
  const linkCompra = (p: P) => (p.checkout_url ? (logado ? `/comprar/${p.slug}` : p.checkout_url) : `/curso/${p.slug}`);
  const externo = (p: P) => !!p.checkout_url && !logado;
  const alvo = (p: P) => (externo(p) ? { target: '_blank', rel: 'noopener' } : {});

  const cartao = (p: P) => (
    <article key={p.id} className={s.produto} data-principal={p.slug === APOSTILA || p.slug === APOSTILA_ANALISTA ? 'sim' : undefined}>
      {CAPAS_DO_SITE[p.slug] && (
        // eslint-disable-next-line @next/next/no-img-element
        <Link href={`/curso/${p.slug}`} className={s.capa}><img src={CAPAS_DO_SITE[p.slug]} alt={`Capa: ${p.nome}`} width={900} height={985} loading="lazy" /></Link>
      )}
      <span className={s.selo}>{SELO[p.slug] ?? 'Material'}</span>
      <h3>{nomeCurto(p.nome)}</h3>
      <ul>{(p.beneficios ?? []).slice(0, 4).map((b) => <li key={b}>{b}</li>)}</ul>
      {p.preco && (() => { const pr = partesPreco(p.preco); return <span className={s.preco}><small>Por apenas</small>{pr.principal}{pr.parcelas && <em>{pr.parcelas}</em>}</span>; })()}
      <a href={linkCompra(p)} {...alvo(p)} className={s.comprar}>Quero este →</a>
      <Link href={`/curso/${p.slug}`} className={s.detalhes}>Ver tudo o que inclui</Link>
    </article>
  );

  return (
    <div className={`tema-site ${s.pagina}`}>
      <Cabecalho />
      <main>
        <section className={s.topo}>
          <div className={`${s.miolo} ${s.topoDentro}`}>
            <div>
              <div className={s.etiquetas}><span>Concurso Detran MA</span><span>Assistente de Trânsito</span>{temAnalista && <span>Analista de Trânsito</span>}</div>
              <h1 className={s.titulo}>Sua vaga no <span>Detran MA</span> começa aqui</h1>
              <p className={s.sub}>
                Apostilas esquematizadas e grifadas, simulados comentados e questões no padrão da banca.
                Tudo feito para quem vai prestar Assistente{temAnalista ? ' ou Analista' : ''} de Trânsito e quer estudar só o que cai.
              </p>
              <div className={s.acoes}>
                {combo
                  ? <a href="#combo" className={s.botao}>Quero o combo das 2 apostilas →</a>
                  : apostila
                    ? <a href={linkCompra(apostila)} {...alvo(apostila)} className={s.botao}>Quero a Apostila Bizurada →</a>
                    : <a href="#materiais" className={s.botao}>Ver os materiais ↓</a>}
                <a href="#materiais" className={s.botaoLinha}>Monte o seu kit</a>
              </div>
            </div>
            <div className={s.marca}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className={s.logo}><img src="/img/detran-ma/logo.webp" alt="Logo do Detran MA" width={183} height={125} /></span>
              <div className={s.status}>
                <div><b>{situacao}</b><small>Situação</small></div>
                <div><b>{edital?.data_prova ? dataBr(edital.data_prova) : 'A definir'}</b><small>Prova</small></div>
                <div><b>{edital?.banca ?? 'FCC'}</b><small>Banca</small></div>
                <div><b>{temAnalista ? 'Médio e superior' : 'Médio'}</b><small>Escolaridade</small></div>
              </div>
            </div>
          </div>
        </section>

        {combo && (
          <section className={s.secao} id="combo">
            <div className={s.miolo}>
              <div className={s.combo}>
                {CAPAS_DO_SITE[combo.slug] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <Link href={`/curso/${combo.slug}`} className={s.comboCapa}><img src={CAPAS_DO_SITE[combo.slug]} alt="Capa do combo: Apostila Bizurada de Assistente e de Analista de Trânsito" width={900} height={985} /></Link>
                )}
                <div className={s.comboTexto}>
                  <span className={s.comboSelo}>Combo · 2 apostilas</span>
                  <h2 className={s.h2}>Assistente <span>+</span> Analista de Trânsito</h2>
                  <p className={s.texto}>
                    As provas são no mesmo dia: Assistente de manhã e Analista à tarde. Leve as duas Apostilas Bizuradas e
                    concorra aos dois cargos pagando menos.
                  </p>
                  <ul className={s.comboLista}>{(combo.beneficios ?? []).slice(0, 5).map((b) => <li key={b}>{b}</li>)}</ul>
                  <div className={s.comboCompra}>
                    {combo.preco && (() => { const pr = partesPreco(combo.preco); return (
                      <span className={s.preco}>
                        <small>{economia > 0 ? <>De <s>{reais(separadas)}</s> por</> : 'Por apenas'}</small>
                        {pr.principal}{pr.parcelas && <em>{pr.parcelas}</em>}
                      </span>
                    ); })()}
                    <a href={linkCompra(combo)} {...alvo(combo)} className={s.botao}>Quero o combo →</a>
                  </div>
                  {economia > 0 && <p className={s.economia}>Você economiza {reais(economia)} em relação às duas apostilas separadas.</p>}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className={s.secao} id="materiais">
          <div className={s.miolo}>
            <span className={s.rotulo}>//Materiais</span>
            <h2 className={s.h2}>Monte o seu kit</h2>
            <p className={s.texto}>Comece pela apostila do seu cargo e treine com os simulados e as questões. Cada material é vendido separado: leve só o que você precisa.</p>
            {doAssistente.length + doAnalista.length === 0 ? (
              <p className={s.texto}>Os materiais abrem para venda em breve. Enquanto isso, baixe os materiais grátis.</p>
            ) : (
              <>
                {doAssistente.length > 0 && (
                  <div className={s.grupo}>
                    <h3 className={s.grupoTitulo}>Assistente de Trânsito <small>Nível médio · prova de manhã</small></h3>
                    <div className={s.grade}>{doAssistente.map(cartao)}</div>
                    {doAssistente.length > 1 && totalAssistente > 0 && (
                      <div className={s.kit}>
                        <span>Os {doAssistente.length} materiais juntos custam <b>{reais(totalAssistente)}</b>.</span>
                        <span>Acesso imediato após a compra, com o PDF no seu nome.</span>
                      </div>
                    )}
                  </div>
                )}
                {doAnalista.length > 0 && (
                  <div className={s.grupo}>
                    <h3 className={s.grupoTitulo}>Analista de Trânsito <small>Nível superior · prova à tarde</small></h3>
                    <div className={s.grade}>{doAnalista.map(cartao)}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <section className={s.secao}>
          <div className={s.miolo}>
            <span className={s.rotulo}>//Como estudar</span>
            <h2 className={s.h2}>O caminho até a prova</h2>
            <ol className={s.passos}>
              <li><b>Estude pela apostila</b>Cada assunto do edital esquematizado e grifado. Marque o que já estudou no edital verticalizado.</li>
              <li><b>Treine com questões</b>Depois de cada assunto, resolva as listas pelo QR Code e o caderno de questões. Não esqueça de História do Maranhão.</li>
              <li><b>Faça os simulados</b>Um simulado por semana, no tempo da prova. Leia os comentários das questões que errou e revise esses assuntos.</li>
            </ol>
          </div>
        </section>

        <section className={s.secao}>
          <div className={s.miolo}>
            <div className={s.gratis}>
              <div>
                <span className={s.rotulo} style={{ color: '#bfe9fb' }}>//Grátis</span>
                <h2 className={s.h2} style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}>Materiais grátis do Detran MA</h2>
                <p>Crie a sua conta grátis e baixe os PDFs gratuitos para começar a estudar hoje.</p>
              </div>
              <Link href={`/materiais?aba=${EDITAL}`} className={s.botao}>Baixar grátis →</Link>
            </div>
          </div>
        </section>

        <section className={s.secao}>
          <div className={s.miolo}>
            <span className={s.rotulo}>//Dúvidas</span>
            <h2 className={s.h2}>Perguntas frequentes</h2>
            <div className={s.faq}>
              {[sobreEdital, ...PERGUNTAS.filter((x) => (combo || !x.q.includes('combo')) && (temAnalista || !x.q.includes('duas provas')))].map((x) => <details key={x.q}><summary>{x.q}</summary><p>{x.a}</p></details>)}
            </div>
            <p className={s.aviso}>
              Material preparatório independente do Método 120. Não tem vínculo com o Departamento Estadual de Trânsito do Maranhão (Detran MA)
              nem com a banca organizadora. A marca do Detran MA aparece só para identificar o concurso.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
