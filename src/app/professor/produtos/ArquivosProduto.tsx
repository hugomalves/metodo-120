'use client';

import { useState, useTransition, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { enviarPdfProduto } from '@/lib/upload';
import { registrarArquivosProduto, apagarArquivoProduto, renomearArquivoProduto } from '../actions';

type Arquivo = { id: string; titulo: string };

// "Simulado_01-Gabarito comentado.pdf" -> "Simulado 01 - Gabarito comentado"
const tituloDoArquivo = (nome: string) =>
  nome.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim().slice(0, 160) || 'PDF';

// ordem natural: "Simulado 2" antes de "Simulado 10"
const ordemNatural = (a: File, b: File) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' });

// Vários PDFs no mesmo produto: escolha todos de uma vez (Ctrl ou Shift para marcar vários).
// Eles entram na lista na ordem do nome do arquivo; quem comprou vê a lista e abre cada um com a marca d'água.
export function ArquivosProduto({ produtoId, arquivos }: { produtoId: string; arquivos: Arquivo[] }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [estado, setEstado] = useState<{ msg?: string; erro?: string }>({});
  const [progresso, setProgresso] = useState('');

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const lista = Array.from(e.target.files ?? []).sort(ordemNatural);
    e.target.value = '';
    if (!lista.length) return;
    setEstado({});
    const enviados: { titulo: string; caminho: string }[] = [];
    const falhas: string[] = [];
    for (let i = 0; i < lista.length; i++) {
      setProgresso(`Enviando ${i + 1} de ${lista.length}: ${lista[i].name}`);
      try {
        enviados.push({ titulo: tituloDoArquivo(lista[i].name), caminho: await enviarPdfProduto(lista[i]) });
      } catch (err) {
        falhas.push(`${lista[i].name} (${err instanceof Error ? err.message : 'erro'})`);
      }
    }
    setProgresso('');
    if (enviados.length) {
      const r = await registrarArquivosProduto(produtoId, enviados);
      setEstado(r.erro ? { erro: r.erro } : { msg: r.ok });
    }
    if (falhas.length) setEstado((x) => ({ ...x, erro: `Não foram enviados: ${falhas.join('; ')}` }));
    router.refresh();
  }

  function apagar(a: Arquivo) {
    if (!window.confirm(`Apagar "${a.titulo}"? Quem comprou deixa de ver este PDF.`)) return;
    iniciar(async () => { const r = await apagarArquivoProduto(a.id); setEstado(r.erro ? { erro: r.erro } : { msg: r.ok }); router.refresh(); });
  }

  function renomear(a: Arquivo) {
    const novo = window.prompt('Nome que o aluno vê:', a.titulo);
    if (!novo || novo.trim() === a.titulo) return;
    iniciar(async () => { const r = await renomearArquivoProduto(a.id, novo); setEstado(r.erro ? { erro: r.erro } : { msg: r.ok }); router.refresh(); });
  }

  return (
    <section style={{ marginTop: 16, paddingTop: 14, borderTop: '1px dashed var(--borda, #d9dee7)', display: 'flex', flexDirection: 'column', gap: 10 }} aria-label="Vários PDFs do produto">
      <div>
        <b>PDFs do produto (vários)</b>
        <p className="suave" style={{ margin: '4px 0 0', fontSize: 14 }}>
          Use aqui quando o produto tem mais de um PDF (ex.: 5 simulados com prova e gabarito = 10 PDFs). Escolha todos de uma vez segurando Ctrl (ou Shift).
          Eles entram na ordem do nome do arquivo, e o nome do arquivo vira o nome que o aluno vê (dá para mudar depois).
        </p>
      </div>
      <input type="file" accept="application/pdf" multiple onChange={aoEscolher} disabled={!!progresso} style={{ paddingBlock: 8 }} aria-label="Escolher PDFs" />
      {progresso && <span className="suave" role="status">{progresso}…</span>}
      {estado.msg && <span className="ok" role="status">{estado.msg}</span>}
      {estado.erro && <span className="erro" role="alert">{estado.erro}</span>}
      {arquivos.length > 0 ? (
        <ol style={{ margin: 0, paddingLeft: 22, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {arquivos.map((a) => (
            <li key={a.id}>
              <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <span>{a.titulo}</span>
                <button type="button" className="btn btn-linha" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => renomear(a)} disabled={pendente}>Renomear</button>
                <button type="button" className="btn btn-linha" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => apagar(a)} disabled={pendente}>Apagar</button>
              </span>
            </li>
          ))}
        </ol>
      ) : <span className="suave" style={{ fontSize: 14 }}>Nenhum PDF na lista ainda.</span>}
    </section>
  );
}
