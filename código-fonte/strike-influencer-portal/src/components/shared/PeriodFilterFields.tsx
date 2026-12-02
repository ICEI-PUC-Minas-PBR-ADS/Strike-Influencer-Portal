import { Select } from "@/components/ui";
import { type Period, periodLabelPt, getRecentPeriodOptionsBrazil } from "@/lib/dates/dateRanges";

const PERIODS: Period[] = ["week", "month", "quarter", "semiannual", "year"];

/** How many periods back the <select> offers, tuned per granularity so the list stays a sane length. */
const RECENT_OPTIONS_COUNT: Record<Period, number> = {
  week: 12,
  month: 12,
  quarter: 8,
  semiannual: 6,
  year: 5,
};

/**
 * Filtro de período de um formulário GET: a granularidade em botões
 * segmentados (rádios com cara de botão, ver .segmentado em globals.css) e o
 * período específico num <select>. Trocar a granularidade e filtrar faz o
 * servidor refazer a lista: um `periodKey` de outra granularidade é inválido
 * e a página cai no período atual da nova granularidade.
 */
export function PeriodFilterFields({ period, periodKey }: { period: Period; periodKey: string }) {
  const options = getRecentPeriodOptionsBrazil(period, RECENT_OPTIONS_COUNT[period]);

  return (
    <>
      <fieldset className="segmentado">
        <legend className="sr-only">Agrupar por</legend>
        {PERIODS.map((p) => (
          <label key={p}>
            <input type="radio" name="period" value={p} defaultChecked={p === period} className="sr-only" />
            <span>{periodLabelPt(p)}</span>
          </label>
        ))}
      </fieldset>
      <Select name="periodKey" defaultValue={periodKey} className="!w-auto" aria-label="Período">
        {options.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </Select>
    </>
  );
}
