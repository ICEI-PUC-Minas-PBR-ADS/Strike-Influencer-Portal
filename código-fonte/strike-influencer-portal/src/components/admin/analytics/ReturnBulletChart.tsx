import { formatNumberBR } from "@/lib/shared/format";

export interface ReturnBulletRow {
  id: string;
  name: string;
  revenue: number;
  investment: number;
  /** Receita ÷ investimento; nulo sem investimento. */
  roi: number | null;
}

/**
 * "As vendas pagaram o envio?" — uma linha por influenciador que recebeu
 * produtos no período: a barra preta é o quanto vendeu, o traço amarelo é
 * quanto a Strike investiu (produtos + frete). Barra passando do traço = o
 * envio se pagou. Um eixo só (R$), comum a todas as linhas; vendas e retorno
 * escritos em cada linha. Em HTML para o nome caber inteiro no celular.
 */
export function ReturnBulletChart({
  rows,
  formatValue,
}: {
  rows: ReturnBulletRow[];
  formatValue: (value: number) => string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-strike-muted">Nenhum envio registrado no período.</p>;
  }
  const max = Math.max(...rows.flatMap((r) => [r.revenue, r.investment]), 1);
  const pct = (v: number) => `${Math.min((v / max) * 100, 100)}%`;

  return (
    <div>
      <ul className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-strike-muted" aria-hidden="true">
        <li className="flex items-center gap-2">
          <span className="inline-block h-2 w-4 rounded-r bg-chart-ink" /> Vendas no período
        </li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-3.5 w-[3px] rounded-sm bg-strike-yellow ring-1 ring-strike-black" /> Investimento em
          envios
        </li>
      </ul>
      <ul className="space-y-4">
        {rows.map((r) => {
          const roiTexto = r.roi === null ? "sem envio" : `${formatNumberBR(r.roi, 1)}x`;
          const abaixo = r.roi !== null && r.roi < 1;
          return (
            <li
              key={r.id}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[11rem_1fr_9rem]"
            >
              <span className="truncate text-sm font-medium" title={r.name}>
                {r.name}
              </span>
              <span className="text-right text-sm sm:order-3">
                <span className="font-semibold">{formatValue(r.revenue)}</span>
                <span className={`block text-xs ${abaixo ? "font-semibold text-strike-danger" : "text-strike-muted"}`}>
                  {abaixo ? `${roiTexto}, abaixo do custo` : `${roiTexto} de retorno`}
                </span>
              </span>
              <div
                className="relative col-span-2 h-5 sm:order-2 sm:col-span-1"
                role="img"
                aria-label={`${r.name}: vendas ${formatValue(r.revenue)}, investimento ${formatValue(r.investment)}, retorno ${roiTexto}`}
              >
                <div className="absolute inset-x-0 top-1/2 h-px bg-chart-grid" />
                <div
                  className="absolute left-0 top-1/2 h-2.5 -translate-y-1/2 rounded-r bg-chart-ink"
                  style={{ width: pct(r.revenue), minWidth: r.revenue > 0 ? 2 : 0 }}
                />
                <div
                  className="absolute top-0 h-5 w-[3px] -translate-x-1/2 rounded-sm bg-strike-yellow ring-1 ring-strike-black"
                  style={{ left: pct(r.investment) }}
                  title={`Investimento: ${formatValue(r.investment)}`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
