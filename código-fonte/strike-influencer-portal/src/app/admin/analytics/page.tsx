import Link from "next/link";
import { temNivel } from "@/lib/auth/adminRoles";
import { verifyAdminSession } from "@/lib/auth/dal";
import {
  getPeriodRangeBrazil,
  getPreviousPeriodKeyBrazil,
  getPreviousPeriodRangeBrazil,
  getRecentPeriodOptionsBrazil,
  resolvePeriodParamsBrazil,
} from "@/lib/dates/dateRanges";
import {
  type InfluencerFullMetrics,
  getInfluencerFullMetricsForPeriod,
  getProgramRevenueForPeriod,
  getReversalsForPeriod,
} from "@/lib/analytics/analytics";
import {
  comparableRange,
  periodKeyLabelPt,
  pontosDeAtencao,
  shortPeriodTick,
  type Variacao,
  variacao,
} from "@/lib/analytics/insights";
import { KpiTile } from "@/components/admin/analytics/KpiTile";
import { BotaoPdf } from "@/components/admin/analytics/BotaoPdf";
import { ReturnBulletChart } from "@/components/admin/analytics/ReturnBulletChart";
import { computeRoi } from "@/lib/analytics/roi";
import { CONTENT_TYPE_POINTS } from "@/lib/analytics/contentPoints";
import {
  SCORE_WEIGHT_CONTENT,
  SCORE_WEIGHT_CONVERSION,
  SCORE_WEIGHT_ORDERS,
  SCORE_WEIGHT_REVENUE,
  SCORE_WEIGHT_ROI,
} from "@/lib/analytics/score";
import { formatBRL, formatNumberBR } from "@/lib/shared/format";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { Pagination } from "@/components/shared/Pagination";
import { PeriodFilterFields } from "@/components/shared/PeriodFilterFields";
import { resolvePage } from "@/lib/shared/pagination";
import { ColumnChart, type PontoDeColuna } from "@/components/charts/ColumnChart";
import { Button, Card } from "@/components/ui";

const TREND_POINTS = 8;

type SortKey =
  | "revenue"
  | "orderCount"
  | "averageOrderValue"
  | "commission"
  | "investment"
  | "roi"
  | "clicks"
  | "conversionRate"
  | "contentPoints"
  | "score";

const SORT_LABELS: Record<SortKey, string> = {
  revenue: "Vendas",
  orderCount: "Pedidos",
  averageOrderValue: "Ticket médio",
  commission: "Comissão",
  investment: "Investimento",
  roi: "ROI",
  clicks: "Cliques",
  conversionRate: "Conversão",
  contentPoints: "Conteúdo",
  score: "Pontuação",
};

function sortValue(row: InfluencerFullMetrics, sort: SortKey): number {
  if (sort === "roi") return row.roi?.ratio ?? -Infinity;
  if (sort === "score") return row.score ?? -Infinity;
  if (sort === "conversionRate") return row.conversionRate ?? -Infinity;
  return row[sort];
}

/** Soma do que os números principais precisam, de um conjunto de linhas. */
function somar(linhas: InfluencerFullMetrics[]) {
  return linhas.reduce(
    (acc, r) => ({
      revenue: acc.revenue + r.revenue,
      orderCount: acc.orderCount + r.orderCount,
      commission: acc.commission + r.commission,
      investment: acc.investment + r.investment,
      clicks: acc.clicks + r.clicks,
    }),
    { revenue: 0, orderCount: 0, commission: 0, investment: 0, clicks: 0 },
  );
}

const RETORNO_MAX_LINHAS = 10;

const peso = (w: number) => `${Math.round(w * 100)}%`;

/** Texto de rodapé da tabela; montado das constantes para nunca divergir do cálculo. */
const NOTA_DA_PONTUACAO =
  `Conteúdo: só o que a equipe conferiu, por data de publicação (reel ${CONTENT_TYPE_POINTS.REEL} pts, ` +
  `post ${CONTENT_TYPE_POINTS.POST}, story ${CONTENT_TYPE_POINTS.STORY}; entre parênteses, a quantidade). ` +
  `Pontuação de 0 a 100: receita ${peso(SCORE_WEIGHT_REVENUE)}, ROI ${peso(SCORE_WEIGHT_ROI)}, ` +
  `conteúdo ${peso(SCORE_WEIGHT_CONTENT)}, pedidos ${peso(SCORE_WEIGHT_ORDERS)} e ` +
  `conversão ${peso(SCORE_WEIGHT_CONVERSION)}, comparando os influenciadores no período.`;

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; periodKey?: string; sort?: string; dir?: string; page?: string }>;
}) {
  const sessao = await verifyAdminSession();

  const {
    period: periodParam,
    periodKey: periodKeyParam,
    sort: sortParam,
    dir: dirParam,
    page: pageParam,
  } = await searchParams;
  const { period, periodKey } = resolvePeriodParamsBrazil(periodParam, periodKeyParam);
  const sort: SortKey = sortParam && sortParam in SORT_LABELS ? (sortParam as SortKey) : "score";
  const dir: "asc" | "desc" = dirParam === "asc" ? "asc" : "desc";

  const { start, end } = getPeriodRangeBrazil(period, periodKey);
  const agora = new Date();
  const geradoEm = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(agora);
  // Período em andamento compara com o mesmo ponto do anterior (dia 9 contra dia 9).
  const anterior = comparableRange({ start, end }, getPreviousPeriodRangeBrazil(period, periodKey), agora);
  const periodoEncerrado = agora.getTime() >= end.getTime();
  const nomeDoPeriodo = periodKeyLabelPt(period, periodKey);
  const nomeDoAnterior = periodKeyLabelPt(period, getPreviousPeriodKeyBrazil(period, periodKey));

  const [rows, prevRows, navCounts, estornos] = await Promise.all([
    getInfluencerFullMetricsForPeriod(start, end),
    getInfluencerFullMetricsForPeriod(anterior.start, anterior.end),
    getAdminNavCounts(),
    getReversalsForPeriod(start, end),
  ]);

  const totals = somar(rows);
  const prevTotals = somar(prevRows);
  const avgOrderValue = totals.orderCount > 0 ? totals.revenue / totals.orderCount : 0;
  const programRoi = computeRoi(totals.revenue, totals.investment);
  const prevProgramRoi = computeRoi(prevTotals.revenue, prevTotals.investment);
  const conversaoDoPrograma = totals.clicks > 0 ? totals.orderCount / totals.clicks : null;
  const ativos = rows.filter((r) => r.status === "ACTIVE");
  const ativosComVenda = ativos.filter((r) => r.orderCount > 0).length;
  const textoAnterior = (valor: string) => `${valor} ${anterior.parcial ? "no mesmo ponto de" : "em"} ${nomeDoAnterior}`;

  const vendasAntes = new Map(prevRows.map((r) => [r.influencerId, { revenue: r.revenue }]));
  const pontos = pontosDeAtencao(rows, vendasAntes, {
    conteudosAguardando: navCounts.pendingContent,
    contatosVencidos: navCounts.prospectFollowUpsDue,
    estornos,
    periodoEncerrado,
  });

  // Tendência: vendas do programa nos últimos TREND_POINTS períodos desta granularidade, do mais antigo ao atual.
  const trendOptions = [...getRecentPeriodOptionsBrazil(period, TREND_POINTS)].reverse();
  const trendPoints: PontoDeColuna[] = await Promise.all(
    trendOptions.map(async (option, i) => {
      const range = getPeriodRangeBrazil(period, option.key);
      const value = await getProgramRevenueForPeriod(range.start, range.end);
      const parcial = i === trendOptions.length - 1 && agora.getTime() < range.end.getTime();
      return {
        key: option.key,
        tick: shortPeriodTick(period, option.key),
        label: `${periodKeyLabelPt(period, option.key)}${parcial ? " (parcial)" : ""}`,
        value,
      };
    }),
  );

  const retornoDosEnvios = rows
    .filter((r) => r.investment > 0)
    .sort((a, b) => b.investment - a.investment)
    .slice(0, RETORNO_MAX_LINHAS)
    .map((r) => ({ id: r.influencerId, name: r.name, revenue: r.revenue, investment: r.investment, roi: r.roi?.ratio ?? null }));

  const top = (key: SortKey, filter?: (r: InfluencerFullMetrics) => boolean) => {
    const eligible = filter ? rows.filter(filter) : rows;
    return [...eligible].sort((a, b) => sortValue(b, key) - sortValue(a, key)).slice(0, 5);
  };

  const topRevenue = top("revenue", (r) => r.revenue > 0);
  const topRoi = top("roi", (r) => r.roi !== null);
  const topScore = top("score", (r) => r.score !== null);
  const topContent = top("contentPoints", (r) => r.contentPoints > 0);

  const sortedTable = [...rows].sort((a, b) => {
    const diff = sortValue(a, sort) - sortValue(b, sort);
    return dir === "asc" ? diff : -diff;
  });
  // A pontuação normaliza contra o conjunto inteiro, então a tabela é fatiada
  // depois de ordenar (FE-08); as linhas são por influenciador, poucas.
  const pagina = resolvePage(pageParam, sortedTable.length);
  const tablePage = sortedTable.slice(pagina.skip, pagina.skip + pagina.take);

  const exportHref = `/api/admin/analytics/export?period=${period}&periodKey=${periodKey}`;

  function sortHref(key: SortKey): string {
    const nextDir = sort === key && dir === "desc" ? "asc" : "desc";
    return `/admin/analytics?period=${period}&periodKey=${periodKey}&sort=${key}&dir=${nextDir}`;
  }

  function sortArrow(key: SortKey): string {
    if (sort !== key) return "";
    return dir === "desc" ? " ↓" : " ↑";
  }

  return (
    <>
      <TopBar label="Admin">
        {temNivel(sessao.role, "MANAGER") && <Link href="/admin/influencers/new">+ Novo influenciador</Link>}
        <AdminNav sessao={sessao} active="/admin/analytics" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 hidden text-xs font-bold uppercase tracking-[0.16em] text-strike-muted print:block">
              {`Strike · Programa de influenciadores · relatório gerado em ${geradoEm}`}
            </p>
            <h1 className="text-lg font-bold">Análises</h1>
            <p className="text-sm text-strike-muted">
              {`${nomeDoPeriodo.charAt(0).toUpperCase()}${nomeDoPeriodo.slice(1)}${periodoEncerrado ? "" : " (até agora)"}, comparado com ${
                anterior.parcial ? `o mesmo ponto de ${nomeDoAnterior}` : nomeDoAnterior
              }`}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <form method="GET" className="flex flex-wrap items-center gap-2">
              <PeriodFilterFields period={period} periodKey={periodKey} />
              <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
                Filtrar
              </Button>
            </form>
            <a
              href={exportHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-strike-black px-4 text-sm font-bold uppercase tracking-wide hover:bg-strike-black hover:text-strike-white"
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v11" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 20h14" />
              </svg>
              Exportar CSV
            </a>
            <BotaoPdf className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 border-strike-black px-4 text-sm font-bold uppercase tracking-wide hover:bg-strike-black hover:text-strike-white" />
          </div>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile
            label="Vendas"
            value={formatBRL(totals.revenue)}
            variacao={variacao(totals.revenue, prevTotals.revenue)}
            comparacao={textoAnterior(formatBRL(prevTotals.revenue))}
          />
          <KpiTile
            label="Pedidos"
            value={formatNumberBR(totals.orderCount)}
            variacao={variacao(totals.orderCount, prevTotals.orderCount)}
            comparacao={textoAnterior(formatNumberBR(prevTotals.orderCount))}
          />
          <KpiTile
            label="Comissão a pagar"
            value={formatBRL(totals.commission)}
            variacao={variacao(totals.commission, prevTotals.commission)}
            comparacao={textoAnterior(formatBRL(prevTotals.commission))}
          />
          <KpiTile
            label="ROI do programa"
            value={programRoi ? `${formatNumberBR(programRoi.ratio, 1)}x` : "—"}
            variacao={programRoi && prevProgramRoi ? variacao(programRoi.ratio, prevProgramRoi.ratio) : undefined}
            comparacao={prevProgramRoi ? textoAnterior(`${formatNumberBR(prevProgramRoi.ratio, 1)}x`) : undefined}
            hint={programRoi ? "vendas ÷ investimento em envios" : "Sem envios registrados no período"}
          />
        </div>

        <Card className="mb-8">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <dt className="text-[13px] font-medium text-strike-muted">Ticket médio</dt>
              <dd className="mt-1 text-lg font-bold">{formatBRL(avgOrderValue)}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-strike-muted">Investimento em envios</dt>
              <dd className="mt-1 text-lg font-bold">{formatBRL(totals.investment)}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-strike-muted">Cliques nos links</dt>
              <dd className="mt-1 text-lg font-bold">{formatNumberBR(totals.clicks)}</dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-strike-muted">Conversão clique → pedido</dt>
              <dd className="mt-1 text-lg font-bold">
                {conversaoDoPrograma !== null ? `${formatNumberBR(conversaoDoPrograma * 100, 1)}%` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[13px] font-medium text-strike-muted">Ativos com venda</dt>
              <dd className="mt-1 text-lg font-bold">{`${ativosComVenda} de ${ativos.length}`}</dd>
            </div>
          </dl>
        </Card>

        <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <h2 className="mb-1 text-base font-bold">Vendas do programa</h2>
            <p className="mb-4 text-xs text-strike-muted">
              {`Últimos ${TREND_POINTS} períodos; o atual em preto${periodoEncerrado ? "" : ", ainda parcial"}.`}
            </p>
            <ColumnChart points={trendPoints} formato="brl" ariaLabel="Vendas do programa por período" />
          </Card>
          <Card className="lg:col-span-2">
            <h2 className="mb-3 text-base font-bold">Pontos de atenção</h2>
            {pontos.length === 0 ? (
              <p className="text-sm text-strike-muted">Nada pedindo atenção neste período.</p>
            ) : (
              <ul className="space-y-3">
                {pontos.map((ponto) => (
                  <li key={ponto.id} className="flex gap-2 text-sm">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${
                        ponto.tom === "alerta" ? "bg-strike-danger" : "bg-strike-muted"
                      }`}
                    />
                    <div>
                      <div className="font-semibold">
                        {ponto.tom === "alerta" && <span className="sr-only">Atenção: </span>}
                        {ponto.href ? (
                          <Link href={ponto.href} className="underline decoration-strike-yellow decoration-2 underline-offset-2">
                            {ponto.titulo}
                          </Link>
                        ) : (
                          ponto.titulo
                        )}
                      </div>
                      <div className="text-xs text-strike-muted">{ponto.detalhe}</div>
                      {ponto.nomes && <div className="mt-0.5 text-xs">{ponto.nomes.join(", ")}</div>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="mb-8">
          <h2 className="mb-1 text-base font-bold">Melhor geral</h2>
          <p className="mb-4 text-xs text-strike-muted">
            Pontuação de 0 a 100 e de onde ela vem: cada medida vai de 0 (o menor do período) a 100 (o maior).
          </p>
          {topScore.length === 0 ? (
            <p className="text-sm text-strike-muted">É preciso ao menos dois influenciadores para comparar.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Influenciador</th>
                    <th className="py-2 pr-3 text-right">Pontuação</th>
                    <th className="py-2 pr-3">{`Receita (${peso(SCORE_WEIGHT_REVENUE)})`}</th>
                    <th className="py-2 pr-3">{`ROI (${peso(SCORE_WEIGHT_ROI)})`}</th>
                    <th className="py-2 pr-3">{`Conteúdo (${peso(SCORE_WEIGHT_CONTENT)})`}</th>
                    <th className="py-2 pr-3">{`Pedidos (${peso(SCORE_WEIGHT_ORDERS)})`}</th>
                    <th className="py-2">{`Conversão (${peso(SCORE_WEIGHT_CONVERSION)})`}</th>
                  </tr>
                </thead>
                <tbody>
                  {topScore.map((r, i) => (
                    <tr key={r.influencerId} className="border-b border-strike-border last:border-0">
                      <td className="py-2 pr-3 text-strike-muted">{i + 1}</td>
                      <td className="py-2 pr-3 font-medium">{r.name}</td>
                      <td className="py-2 pr-3 text-right text-lg font-bold">{formatNumberBR(r.score!, 0)}</td>
                      <td className="py-2 pr-3">
                        <Barrinha valor={r.scoreBreakdown?.revenue ?? null} />
                      </td>
                      <td className="py-2 pr-3">
                        <Barrinha valor={r.scoreBreakdown?.roi ?? null} />
                      </td>
                      <td className="py-2 pr-3">
                        <Barrinha valor={r.scoreBreakdown?.content ?? null} />
                      </td>
                      <td className="py-2 pr-3">
                        <Barrinha valor={r.scoreBreakdown?.orders ?? null} />
                      </td>
                      <td className="py-2">
                        <Barrinha valor={r.scoreBreakdown?.conversion ?? null} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <LeaderboardCard
            title="Maiores vendas"
            rows={topRevenue}
            renderValue={(r) => formatBRL(r.revenue)}
            renderDetail={(r) => `${formatNumberBR(r.orderCount)} pedido${r.orderCount === 1 ? "" : "s"} · comissão ${formatBRL(r.commission)}`}
          />
          <LeaderboardCard
            title="Melhor ROI"
            rows={topRoi}
            renderValue={(r) => `${formatNumberBR(r.roi!.ratio, 1)}x`}
            renderDetail={(r) => `${formatBRL(r.revenue)} sobre ${formatBRL(r.investment)}`}
          />
          <LeaderboardCard
            title="Mais conteúdo conferido"
            rows={topContent}
            renderValue={(r) => `${formatNumberBR(r.contentPoints)} pts`}
            renderDetail={(r) => `${formatNumberBR(r.contentCount)} conferido${r.contentCount === 1 ? "" : "s"}`}
          />
        </div>

        <Card className="mb-8">
          <h2 className="mb-1 text-base font-bold">As vendas pagaram os envios?</h2>
          <p className="mb-4 text-xs text-strike-muted">
            Quem recebeu produtos no período: a barra preta é o que vendeu; o traço amarelo, o custo do envio (produtos +
            frete). Barra além do traço = o envio se pagou.
          </p>
          <ReturnBulletChart rows={retornoDosEnvios} formatValue={formatBRL} />
        </Card>

        <h2 className="mb-1 text-base font-bold">Todos os influenciadores</h2>
        <p className="mb-3 text-xs text-strike-muted">{NOTA_DA_PONTUACAO}</p>
        <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white print:hidden">
          <table className="analytics-sticky w-full min-w-[1280px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Cupom</th>
                <th className="px-4 py-3" title="Vendas contra o período anterior comparável">
                  Var. vendas
                </th>
                {(
                  [
                    "orderCount",
                    "revenue",
                    "averageOrderValue",
                    "commission",
                    "investment",
                    "roi",
                    "clicks",
                    "conversionRate",
                    "contentPoints",
                    "score",
                  ] as SortKey[]
                ).map((key) => (
                  <th key={key} className="px-4 py-3">
                    <Link href={sortHref(key)} className="hover:text-strike-black">
                      {SORT_LABELS[key]}
                      {sortArrow(key)}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tablePage.map((row) => (
                <tr key={row.influencerId} className="border-b border-strike-border last:border-0">
                  <td className="px-4 py-3 font-medium">
                    <Link
                      href={`/admin/influencers/${row.influencerId}/edit`}
                      className="hover:underline hover:decoration-strike-yellow hover:decoration-2"
                    >
                      {row.name}
                    </Link>
                    {row.status === "INACTIVE" && <span className="ml-1 text-xs font-normal text-strike-muted">(inativo)</span>}
                  </td>
                  <td className="px-4 py-3 text-strike-muted">{row.couponCode ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <CelulaDeVariacao v={variacao(row.revenue, vendasAntes.get(row.influencerId)?.revenue ?? 0)} />
                  </td>
                  <td className="px-4 py-3">{formatNumberBR(row.orderCount)}</td>
                  <td className="px-4 py-3">{formatBRL(row.revenue)}</td>
                  <td className="px-4 py-3">{formatBRL(row.averageOrderValue)}</td>
                  <td className="px-4 py-3 font-semibold">{formatBRL(row.commission)}</td>
                  <td className="px-4 py-3">{formatBRL(row.investment)}</td>
                  <td className="px-4 py-3">{row.roi ? `${formatNumberBR(row.roi.ratio, 1)}x` : "—"}</td>
                  <td className="px-4 py-3">{formatNumberBR(row.clicks)}</td>
                  <td className="px-4 py-3">
                    {row.conversionRate !== null ? `${formatNumberBR(row.conversionRate * 100, 1)}%` : "—"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatNumberBR(row.contentPoints)} pts
                    <span className="ml-1 text-xs text-strike-muted">({formatNumberBR(row.contentCount)})</span>
                  </td>
                  <td className="px-4 py-3">{row.score !== null ? formatNumberBR(row.score, 0) : "—"}</td>
                </tr>
              ))}
              {sortedTable.length === 0 && (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-strike-muted">
                    Nenhum influenciador ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="print:hidden">
          <Pagination pagina={pagina} basePath="/admin/analytics" params={{ period, periodKey, sort, dir }} />
        </div>
        {/* Na impressão (PDF) entra a tabela completa, sem paginação. */}
        <div className="hidden print:block">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="text-left">
                <th className="px-2 py-1.5">Nome</th>
                <th className="px-2 py-1.5">Cupom</th>
                <th className="px-2 py-1.5 text-right">Pedidos</th>
                <th className="px-2 py-1.5 text-right">Vendas</th>
                <th className="px-2 py-1.5 text-right">Ticket médio</th>
                <th className="px-2 py-1.5 text-right">Comissão</th>
                <th className="px-2 py-1.5 text-right">Investimento</th>
                <th className="px-2 py-1.5 text-right">ROI</th>
                <th className="px-2 py-1.5 text-right">Cliques</th>
                <th className="px-2 py-1.5 text-right">Pontuação</th>
              </tr>
            </thead>
            <tbody>
              {sortedTable.map((row) => (
                <tr key={row.influencerId} className="border-b border-strike-border">
                  <td className="px-2 py-1.5 font-medium">
                    {row.name}
                    {row.status === "INACTIVE" ? " (inativo)" : ""}
                  </td>
                  <td className="px-2 py-1.5">{row.couponCode ?? "—"}</td>
                  <td className="px-2 py-1.5 text-right">{formatNumberBR(row.orderCount)}</td>
                  <td className="px-2 py-1.5 text-right">{formatBRL(row.revenue)}</td>
                  <td className="px-2 py-1.5 text-right">{formatBRL(row.averageOrderValue)}</td>
                  <td className="px-2 py-1.5 text-right font-semibold">{formatBRL(row.commission)}</td>
                  <td className="px-2 py-1.5 text-right">{formatBRL(row.investment)}</td>
                  <td className="px-2 py-1.5 text-right">{row.roi ? `${formatNumberBR(row.roi.ratio, 1)}x` : "—"}</td>
                  <td className="px-2 py-1.5 text-right">{formatNumberBR(row.clicks)}</td>
                  <td className="px-2 py-1.5 text-right">{row.score !== null ? formatNumberBR(row.score, 0) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function LeaderboardCard({
  title,
  rows,
  renderValue,
  renderDetail,
}: {
  title: string;
  rows: InfluencerFullMetrics[];
  renderValue: (row: InfluencerFullMetrics) => string;
  renderDetail?: (row: InfluencerFullMetrics) => string | undefined;
}) {
  return (
    <Card>
      <h3 className="mb-3 text-base font-bold">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-strike-muted">Sem dados no período.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((row, i) => (
            <li key={row.influencerId} className="flex items-start justify-between gap-3 text-sm">
              <div className="flex items-start gap-2">
                <span className="text-strike-muted">{i + 1}.</span>
                <div>
                  <div className="font-medium">{row.name}</div>
                  {renderDetail?.(row) && <div className="text-xs text-strike-muted">{renderDetail(row)}</div>}
                </div>
              </div>
              <span className="whitespace-nowrap font-semibold">{renderValue(row)}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** Barra de 0 a 100 de uma medida da pontuação, com o número ao lado (a cor nunca carrega o valor sozinha). */
function Barrinha({ valor }: { valor: number | null }) {
  if (valor === null) return <span className="text-xs text-strike-muted">sem dado</span>;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-strike-border" aria-hidden="true">
        <div className="h-full rounded-full bg-strike-black/80" style={{ width: `${Math.max(0, Math.min(100, valor))}%` }} />
      </div>
      <span className="text-xs tabular-nums">{formatNumberBR(valor, 0)}</span>
    </div>
  );
}

/** Variação das vendas na tabela: seta + texto; queda em vermelho. */
function CelulaDeVariacao({ v }: { v: Variacao }) {
  if (v.pct === null) {
    return <span className="text-xs text-strike-muted">{v.direcao === "alta" ? "novo" : "—"}</span>;
  }
  if (v.direcao === "estavel") return <span className="text-xs text-strike-muted">estável</span>;
  const texto = `${v.direcao === "alta" ? "▲" : "▼"} ${formatNumberBR(Math.abs(v.pct), 0)}%`;
  return (
    <span className={`text-xs font-semibold ${v.direcao === "queda" ? "text-strike-danger" : "text-strike-black"}`}>
      <span className="sr-only">{v.direcao === "alta" ? "alta de " : "queda de "}</span>
      {texto}
    </span>
  );
}
