import Link from 'next/link';
import home from '@/app/home.module.css';
import s from './slideDetran.module.css';
import { partesPreco } from '@/lib/loja';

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
          {preco && <span className={s.preco}><small>Por apenas</small>{partesPreco(preco).principal}{partesPreco(preco).parcelas && <em>{partesPreco(preco).parcelas}</em>}</span>}
          <Link href={href} className="btn-claro grande"><span>Quero a apostila</span><i>→</i></Link>
        </div>
      </div>
      <Link href={href} className={s.painelCapa} aria-label="Ver a Apostila Bizurada do Detran MA">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/detran-ma/capa-apostila.webp" alt="Capa da Apostila Bizurada Detran MA · Assistente de Trânsito" width={900} height={985} />
      </Link>
    </div>
  );
}
