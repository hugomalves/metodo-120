import { variaveisFaltando } from '@/lib/redacaoIA';

// Diz exatamente qual variável falta na Vercel para a pré-correção ligar
export function AvisoIA() {
  const faltam = variaveisFaltando();
  if (!faltam.length) return null;
  return (
    <p className="erro" role="alert" style={{ margin: 0 }}>
      Pré-correção por IA desligada. Este deploy não recebeu: {faltam.map((k, i) => <span key={k}>{i > 0 && ' e '}<code>{k}</code></span>)}.
      Na Vercel, abra o projeto metodo-120 → Settings → Environment Variables, confira o nome exato e se está marcado Production, e faça um Redeploy.
    </p>
  );
}
