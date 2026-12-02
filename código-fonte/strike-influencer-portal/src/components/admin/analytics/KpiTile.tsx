import { Card } from "@/components/ui";
import type { Variacao } from "@/lib/analytics/insights";

/**
 * Número principal das Análises com a variação contra o período anterior
 * comparável. A direção vai por seta e por texto, nunca só pela cor.
 */
export function KpiTile({
  label,
  value,
  variacao,
  comparacao,
  hint,
}: {
  label: string;
  value: string;
  variacao?: Variacao;
  /** Ex.: "R$ 3.200,00 em 1 a 9 de setembro". */
  comparacao?: string;
  hint?: string;
}) {
  const seta = variacao?.direcao === "alta" ? "▲" : variacao?.direcao === "queda" ? "▼" : "■";
  const tom = variacao?.direcao === "queda" ? "text-strike-danger" : "text-strike-black";
  const textoVariacao =
    variacao === undefined
      ? null
      : variacao.pct === null
        ? variacao.direcao === "alta"
          ? "novo no período"
          : "sem base anterior"
        : variacao.direcao === "estavel"
          ? "estável"
          : `${variacao.direcao === "alta" ? "alta" : "queda"} de ${Math.abs(variacao.pct).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`;
  return (
    <Card className="min-w-0">
      <div className="text-[13px] font-medium text-strike-muted">{label}</div>
      <div className="mt-1 text-3xl font-extrabold tracking-tight">{value}</div>
      {textoVariacao && (
        <div className="mt-2 text-xs">
          <span className={`font-semibold ${tom}`}>
            <span aria-hidden="true">{seta} </span>
            {textoVariacao}
          </span>
          {comparacao && <span className="text-strike-muted">{` · antes: ${comparacao}`}</span>}
        </div>
      )}
      {hint && <div className="mt-1 text-xs text-strike-muted">{hint}</div>}
    </Card>
  );
}
