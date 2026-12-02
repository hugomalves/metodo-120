'use client';

import { useActionState, useState } from 'react';
import { CRITERIOS, MOTIVOS_ZERO, type Apontamento } from '@/lib/redacao';
import { corrigirRedacao } from '../acoes';

type Inicial = { notas: (number | null)[]; comentarios: Record<string, string>; fortes: string; melhorar: string; zerada: boolean; motivo: string; apontamentos: Apontamento[]; proxima: string };

const campo = { width: '100%', padding: 8, borderRadius: 4, border: '1px solid var(--linha-forte)', font: 'inherit', fontSize: 14, background: 'var(--fundo)', color: 'var(--texto)' } as const;

// Correção do professor: 4 critérios de 0 a 10 (total ao vivo) ou nota zero com o motivo
export function FormCorrecao({ id, inicial, ehArquivo }: { id: string; inicial: Inicial; ehArquivo: boolean }) {
  const [estado, enviar, pendente] = useActionState(corrigirRedacao, {});
  const [notas, setNotas] = useState(inicial.notas.map((n) => (n == null ? 6 : n)));
  const [zerada, setZerada] = useState(inicial.zerada);
  // apontamentos: os que vieram (da IA ou de uma correção anterior) + os que o professor acrescentar
  const [aps, setAps] = useState<Apontamento[]>(inicial.apontamentos.length ? inicial.apontamentos : []);
  const total = zerada ? 0 : notas.reduce((a, b) => a + b, 0);
  // na folha escrita à mão, todos os motivos valem; no texto digitado, os de caneta e folha não fazem sentido
  const motivos = ehArquivo ? MOTIVOS_ZERO : MOTIVOS_ZERO.slice(0, 5);

  return (
    <form action={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input type="hidden" name="id" value={id} />
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
        <b style={{ fontSize: 15 }}>Nota final</b>
        <span className="display" style={{ fontSize: 34 }}>{total}<small className="suave" style={{ fontSize: 16 }}> / 40</small></span>
      </div>
      {total < 12 && <p className="suave" style={{ margin: 0, fontSize: 13.5 }}>Abaixo de 12: na prova, o candidato seria eliminado.</p>}

      <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600, padding: '10px 12px', border: '1px solid var(--linha-forte)', borderRadius: 4, background: zerada ? 'var(--erro-fundo)' : undefined }}>
        <input type="checkbox" name="zerada" checked={zerada} onChange={(e) => setZerada(e.target.checked)} />
        Atribuir nota zero (motivo do edital)
      </label>
      {zerada && (
        <div className="campo">
          <label htmlFor="mz">Motivo da nota zero</label>
          <select id="mz" name="motivo_zero" defaultValue={inicial.motivo && (motivos as readonly string[]).includes(inicial.motivo) ? inicial.motivo : motivos[0]}>
            {motivos.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      )}

      {CRITERIOS.map((c, i) => (
        <fieldset key={c.n} disabled={zerada} style={{ border: '1px solid var(--linha)', borderRadius: 4, padding: '12px 14px', margin: 0, display: 'flex', flexDirection: 'column', gap: 8, opacity: zerada ? 0.55 : 1 }}>
          <legend style={{ fontWeight: 700, padding: '0 6px' }}>{c.n}. {c.nome}</legend>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input type="range" min={0} max={10} step={1} name={`c${c.n}`} value={notas[i]} aria-label={`Nota do critério ${c.n}`}
              onChange={(e) => setNotas((x) => x.map((v, j) => (j === i ? Number(e.target.value) : v)))} style={{ flex: 1 }} />
            <b className="display" style={{ fontSize: 20, minWidth: 44, textAlign: 'right' }}>{notas[i]}</b>
          </div>
          <span className="suave" style={{ fontSize: 13 }}>{c.dica}</span>
          <textarea name={`com${c.n}`} rows={2} maxLength={1200} defaultValue={inicial.comentarios['c' + c.n] ?? ''} placeholder="Comentário para o aluno (opcional)" aria-label={`Comentário do critério ${c.n}`}
            style={{ width: '100%', padding: 10, borderRadius: 4, border: '1px solid var(--linha-forte)', font: 'inherit', fontSize: 14.5, background: 'var(--fundo)', color: 'var(--texto)' }} />
        </fieldset>
      ))}

      <fieldset style={{ border: '1px solid var(--linha)', borderRadius: 4, padding: '12px 14px', margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <legend style={{ fontWeight: 700, padding: '0 6px' }}>Onde melhorar, trecho a trecho ({aps.length})</legend>
        <input type="hidden" name="ap_n" value={aps.length} />
        <span className="suave" style={{ fontSize: 13 }}>O trecho precisa ser cópia exata do texto do aluno: é assim que ele aparece destacado na redação. Desmarque o que não quiser enviar.</span>
        {aps.map((a, i) => (
          <div key={i} style={{ borderTop: i ? '1px solid var(--linha)' : undefined, paddingTop: i ? 10 : 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}><input type="checkbox" name={`ap_incluir_${i}`} defaultChecked /> Enviar o nº {i + 1}</label>
              <select name={`ap_criterio_${i}`} defaultValue={a.criterio} aria-label={`Critério do apontamento ${i + 1}`} style={{ ...campo, width: 'auto' }}>
                {CRITERIOS.map((c) => <option key={c.n} value={`c${c.n}`}>{c.n}. {c.nome}</option>)}
              </select>
            </div>
            <input name={`ap_trecho_${i}`} defaultValue={a.trecho} maxLength={160} placeholder="Trecho exato do texto do aluno" aria-label={`Trecho ${i + 1}`} style={campo} />
            <textarea name={`ap_problema_${i}`} defaultValue={a.problema} rows={2} maxLength={300} placeholder="O que está errado ou fraco" aria-label={`Problema ${i + 1}`} style={campo} />
            <textarea name={`ap_sugestao_${i}`} defaultValue={a.sugestao} rows={2} maxLength={400} placeholder="Como fica melhor (reescreva o trecho)" aria-label={`Como melhorar ${i + 1}`} style={campo} />
          </div>
        ))}
        {aps.length < 14 && <button type="button" className="btn btn-linha" style={{ alignSelf: 'flex-start' }} onClick={() => setAps((x) => [...x, { criterio: 'c4', trecho: '', problema: '', sugestao: '' }])}>+ Acrescentar apontamento</button>}
      </fieldset>
      <div className="campo"><label htmlFor="px">Meta para a próxima redação</label><textarea id="px" name="proxima" rows={2} maxLength={600} defaultValue={inicial.proxima} placeholder="Ex.: coloque um exemplo com lei ou dado em cada parágrafo de desenvolvimento." /></div>
      <div className="campo"><label htmlFor="pf">Pontos fortes</label><textarea id="pf" name="pontos_fortes" rows={3} maxLength={2000} defaultValue={inicial.fortes} /></div>
      <div className="campo"><label htmlFor="pm">Para subir a nota</label><textarea id="pm" name="pontos_melhorar" rows={3} maxLength={2000} defaultValue={inicial.melhorar} /></div>
      <div className="linha-flex">
        <button className="btn btn-azul" disabled={pendente}>{pendente ? 'Enviando…' : 'Enviar correção ao aluno'}</button>
        {estado.erro && <span role="alert" className="erro">{estado.erro}</span>}
        {estado.ok && <span role="status" className="ok">{estado.ok}</span>}
      </div>
    </form>
  );
}
