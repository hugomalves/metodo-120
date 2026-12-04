import Link from 'next/link';
import home from '@/app/home.module.css';
import s from './slideDetran.module.css';
import { partesPreco } from '@/lib/loja';

// Slide da vitrine: Apostila Bizurada · Assistente de Trânsito · Detran MA
// Foto do prédio do Detran MA com o logo e uma capa desenhada da apostila por cima.
// Também serve para o combo das 2 apostilas (Assistente + Analista): troque cargo, título, capa e botão.
type Props = {
  preco: string | null; beneficios: string[]; href: string;
  selo?: string; cargo?: string; titulo?: [string, string]; sub?: string; imagem?: string; alt?: string; botao?: string;
};
export function SlideApostilaDetran({
  preco, beneficios, href, selo = 'Lançamento', cargo = 'Assistente de Trânsito · Detran MA', titulo = ['Apostila', 'Bizurada'],
  sub = 'Tudo esquematizado e grifado, com questões da FCC para você treinar do jeito da prova.',
  imagem = '/img/detran-ma/capa-apostila.webp', alt = 'Capa da Apostila Bizurada Detran MA · Assistente de Trânsito', botao = 'Quero a apostila',
}: Props) {
  return (
    <div className={home.heroDentro}>
      <div>
        <div className={home.etiquetas}><span>//Oferta</span><span>{selo}</span></div>
        <p className={s.cargo}>{cargo}</p>
        <h2 className={`display ${home.heroTitulo} ${s.titulo}`}>{titulo[0]} <span>{titulo[1]}</span></h2>
        <p className={s.sub}>{sub}</p>
        {beneficios.length > 0 && (
          <ul className={s.lista}>{beneficios.slice(0, 6).map((b) => <li key={b}>{b}</li>)}</ul>
        )}
        <div className={s.compra}>
          {preco && <span className={s.preco}><small>Por apenas</small>{partesPreco(preco).principal}{partesPreco(preco).parcelas && <em>{partesPreco(preco).parcelas}</em>}</span>}
          <Link href={href} className="btn-claro grande"><span>{botao}</span><i>→</i></Link>
        </div>
      </div>
      <Link href={href} className={s.painelCapa} aria-label={alt}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imagem} alt={alt} width={900} height={985} />
      </Link>
    </div>
  );
}
