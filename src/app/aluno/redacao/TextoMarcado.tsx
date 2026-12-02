import { Fragment, type ReactNode } from 'react';
import type { Apontamento } from '@/lib/redacao';
import s from './redacao.module.css';

type Faixa = { ini: number; fim: number; n: number };

// acha o trecho no parágrafo: primeiro igual, depois sem diferença de maiúsculas
function achar(par: string, trecho: string): number {
  const i = par.indexOf(trecho);
  return i >= 0 ? i : par.toLowerCase().indexOf(trecho.toLowerCase());
}

// Texto da redação com os trechos dos apontamentos destacados e numerados (1, 2, 3…)
export function TextoMarcado({ texto, apontamentos = [] }: { texto: string; apontamentos?: Apontamento[] }) {
  const pars = texto.split(/\n+/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const faixas: Faixa[][] = pars.map(() => []);
  apontamentos.forEach((a, k) => {
    const t = a.trecho.replace(/\s+/g, ' ').trim();
    if (t.length < 3) return;
    for (let i = 0; i < pars.length; i++) {
      const ini = achar(pars[i], t);
      if (ini < 0) continue;
      const fim = ini + t.length;
      if (faixas[i].some((f) => ini < f.fim && fim > f.ini)) continue;   // não sobrepõe outro destaque
      faixas[i].push({ ini, fim, n: k + 1 });
      return;
    }
  });
  return (
    <>
      {pars.map((par, i) => {
        const fs = faixas[i].sort((a, b) => a.ini - b.ini);
        const partes: ReactNode[] = [];
        let pos = 0;
        fs.forEach((f) => {
          if (f.ini > pos) partes.push(<Fragment key={`t${pos}`}>{par.slice(pos, f.ini)}</Fragment>);
          partes.push(<mark key={`m${f.n}`} className={s.marca}>{par.slice(f.ini, f.fim)}<sup>{f.n}</sup></mark>);
          pos = f.fim;
        });
        if (pos < par.length) partes.push(<Fragment key={`t${pos}`}>{par.slice(pos)}</Fragment>);
        return <p key={i}>{partes}</p>;
      })}
    </>
  );
}
