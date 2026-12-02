import Link from 'next/link';
import home from '@/app/home.module.css';
import s from './slideDetran.module.css';

// Slide da vitrine: Apostila Bizurada · Assistente de Trânsito · Detran MA
// Foto do prédio do Detran MA com o logo e uma capa desenhada da apostila por cima.
export function SlideApostilaDetran({ preco, beneficios, href }: { preco: string | null; beneficios: string[]; href: string }) {
  return (
    <div className={home.heroDentro}>
      <div>
        <div className={home.etiquetas}><span>//Oferta</span><span>Lançamento</span></div>
        <p className={s.cargo}>Assistente de Trânsito · Detran MA</p>
        <h2 className={`display ${home.heroTitulo} ${s.titulo}`}>Apostila <span>Bizurada</span></h2>
        <p className={s.sub}>Tudo esquematizado e grifado, com questões da FCC para você treinar do jeito da prova.</p>
        {beneficios.length > 0 && (
          <ul className={s.lista}>{beneficios.slice(0, 6).map((b) => <li key={b}>{b}</li>)}</ul>
        )}
        <div className={s.compra}>
          {preco && <span className={s.preco}><small>Por apenas</small>{preco}</span>}
          <Link href={href} className="btn-claro grande"><span>Quero a apostila</span><i>→</i></Link>
        </div>
      </div>
      <div className={s.painel} aria-hidden="true">
        <div className={s.foto} />
        <span className={s.logo}><img src="/img/detran-ma/logo.webp" alt="" width={183} height={125} /></span>
        <div className={s.capa}>
          <small>Concurso Detran MA</small>
          <b>Apostila<br />Bizurada</b>
          <span className={s.faixa}>Assistente de Trânsito</span>
          <em>PDF com o seu nome</em>
        </div>
      </div>
    </div>
  );
}
