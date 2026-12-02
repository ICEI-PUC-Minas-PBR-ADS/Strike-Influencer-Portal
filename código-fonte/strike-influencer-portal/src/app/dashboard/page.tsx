import { verifyInfluencerSession } from "@/lib/auth/dal";
import { getInfluencerDashboardData } from "@/lib/influencers/queries";
import { formatarTaxa } from "@/lib/influencers/commission";
import { Button, Input, Label, StatTile } from "@/components/ui";
import { formatBRL, formatNumberBR } from "@/lib/shared/format";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { CommissionHistory } from "@/components/dashboard/CommissionHistory";
import { Pagination } from "@/components/shared/Pagination";
import { GoalProgressBar } from "@/components/shared/GoalProgressBar";
import { getCurrentMonthKeyBrazil } from "@/lib/dates/dateRanges";
import { getInfluencerGoalForMonth } from "@/lib/goals/queries";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { shortPeriodTick } from "@/lib/analytics/insights";
import { ColumnChart, type PontoDeColuna } from "@/components/charts/ColumnChart";
import { CopyButton } from "@/components/shared/CopyButton";
import { getCargaDoInfluenciador } from "@/lib/merito/queries";
import { FaixaDeCarga } from "@/components/merito/Carga";
import Link from "next/link";

const MESES_NO_GRAFICO = 6;

export default async function InfluencerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; page?: string }>;
}) {
  const session = await verifyInfluencerSession();
  const { from, to, page } = await searchParams;

  const {
    influencer,
    effectiveFrom,
    effectiveTo,
    orders,
    pagina,
    orderCount,
    revenue,
    discountGiven,
    aov,
    commission,
    monthStart,
    monthProductValue,
    monthCommission,
    monthRate,
    isCommissionPaid,
    commissionHistory,
    totalClicks,
  } = await getInfluencerDashboardData(session.influencerId, from, to, page);
  const [meta, carga] = await Promise.all([
    getInfluencerGoalForMonth(session.influencerId, getCurrentMonthKeyBrazil()),
    getCargaDoInfluenciador(session.influencerId),
  ]);
  // A meta de conteúdo só aparece quando o influenciador registra conteúdo (lib/content/feature.ts).
  const mostrarMetaDeConteudo = conteudoDoInfluenciadorAtivo();
  const temMeta =
    meta !== null && (meta.revenue.target !== null || (mostrarMetaDeConteudo && meta.content.target !== null));

  const monthName = monthStart.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  const primeiroNome = influencer.name.split(" ")[0];
  // Quem acabou de entrar (sem clique, venda ou conteúdo) ganha o passo a passo no topo.
  const comecando =
    totalClicks === 0 &&
    commissionHistory.every((mes) => mes.commissionForMonth === 0) &&
    carga.pontos === 0 &&
    carga.recorde === null;
  // Últimos 6 meses do histórico (vem do mais recente ao mais antigo), na ordem do gráfico.
  const comissaoPorMes: PontoDeColuna[] = commissionHistory
    .slice(0, MESES_NO_GRAFICO)
    .reverse()
    .map((mes, i, lista) => ({
      key: mes.key,
      tick: shortPeriodTick("month", mes.key),
      label: `${mes.label}${i === lista.length - 1 ? " (até hoje)" : ""}`,
      value: mes.commissionForMonth,
    }));

  return (
    <>
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <header className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight">{`Olá, ${primeiroNome}`}</h1>
          {influencer.coupon ? (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="text-strike-muted">Seu cupom</span>
              <span
                id="cupom"
                className="rounded-md border border-dashed border-strike-black/40 bg-strike-white px-2.5 py-1 font-bold tracking-wide"
              >
                {influencer.coupon.code}
              </span>
              <CopyButton text={influencer.coupon.code} label="Copiar cupom" targetId="cupom" />
            </div>
          ) : (
            <p className="mt-2 text-sm text-strike-muted">Seu cupom ainda está sendo criado pela equipe.</p>
          )}
        </header>

        {comecando && (
          <section className="mb-8 rounded-xl border border-strike-border bg-strike-white p-5 sm:p-6" aria-labelledby="comece-por-aqui">
            <h2 id="comece-por-aqui" className="mb-4 text-lg">
              Comece por aqui
            </h2>
            <ol className="grid gap-5 sm:grid-cols-3">
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-strike-black text-sm font-extrabold text-strike-yellow">
                  1
                </span>
                <span className="text-sm">
                  <span className="block font-bold">Divulgue o seu cupom</span>
                  Quem compra com ele ganha desconto, e a venda vira comissão para você.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-strike-black text-sm font-extrabold text-strike-yellow">
                  2
                </span>
                <span className="text-sm">
                  <span className="block font-bold">Gere links dos produtos</span>
                  Coloque na bio e nos stories.{" "}
                  <Link href="/dashboard/links" className="font-semibold underline decoration-strike-yellow decoration-2 underline-offset-2">
                    Criar meu primeiro link
                  </Link>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-strike-black text-sm font-extrabold text-strike-yellow">
                  3
                </span>
                <span className="text-sm">
                  <span className="block font-bold">Poste com a Strike</span>
                  Cada conteúdo conferido pela equipe vira carga na sua barra do mês.
                </span>
              </li>
            </ol>
          </section>
        )}

        <FaixaDeCarga carga={carga} />

        <section
          className="mb-8 grid gap-6 rounded-xl bg-strike-black p-5 text-strike-white sm:p-6 lg:grid-cols-5"
          aria-labelledby="sua-comissao"
        >
          <div className="lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="sua-comissao" className="text-sm font-medium text-white/70">
                {`Sua comissão em ${monthName}`}
              </h2>
              {monthCommission > 0 && (
                <span
                  className={
                    isCommissionPaid
                      ? "rounded-full bg-strike-yellow px-2 py-0.5 text-xs font-bold text-strike-black"
                      : "rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/80"
                  }
                >
                  {isCommissionPaid ? "Pago" : "Pagamento pendente"}
                </span>
              )}
            </div>
            <p className="mt-1 break-words text-5xl font-extrabold leading-none tracking-tight text-strike-yellow">
              {formatBRL(monthCommission)}
            </p>
            <p className="mt-3 max-w-sm text-sm text-white/70">
              {`${formatarTaxa(monthRate)} sobre ${formatBRL(monthProductValue)} em produtos vendidos com o seu cupom. Frete, impostos e parcelamento não entram na conta.`}
            </p>
          </div>
          <div className="min-w-0 lg:col-span-3">
            <h3 className="mb-2 text-sm font-medium text-white/70">Sua comissão nos últimos 6 meses</h3>
            <ColumnChart
              points={comissaoPorMes}
              formato="brl"
              tema="escuro"
              altura={170}
              ariaLabel="Sua comissão nos últimos 6 meses"
            />
          </div>
        </section>

        {meta && temMeta && (
          <section className="mb-8 rounded-xl border border-strike-border bg-strike-white p-5 sm:p-6" aria-labelledby="sua-meta">
            <h2 id="sua-meta" className="mb-1 text-lg font-bold">
              {`Sua meta de ${monthName}`}
            </h2>
            <p className="mb-4 text-sm text-strike-muted">
              {mostrarMetaDeConteudo
                ? "Vendas com o seu cupom e conteúdos conferidos pela equipe neste mês."
                : "Vendas com o seu cupom neste mês."}
            </p>
            <div className={mostrarMetaDeConteudo ? "grid gap-5 sm:grid-cols-2" : "max-w-md"}>
              <GoalProgressBar progress={meta.revenue} formatar={formatBRL} rotulo="Vendas" />
              {mostrarMetaDeConteudo && (
                <GoalProgressBar progress={meta.content} formatar={(n) => formatNumberBR(n)} rotulo="Conteúdos" />
              )}
            </div>
          </section>
        )}

        <h2 className="mb-1 text-lg font-bold">Resultados por período</h2>
        <p className="mb-3 text-sm text-strike-muted">Escolha as datas para ver vendas, pedidos e comissão de qualquer período.</p>
        <form method="GET" className="mb-6 flex flex-wrap items-end gap-3">
          <div>
            <Label htmlFor="from">De</Label>
            <Input id="from" name="from" type="date" defaultValue={effectiveFrom} className="!w-auto" />
          </div>
          <div>
            <Label htmlFor="to">Até</Label>
            <Input id="to" name="to" type="date" defaultValue={effectiveTo} className="!w-auto" />
          </div>
          <Button type="submit" variant="ghost">
            Filtrar
          </Button>
          {(from || to) && (
            <a href="/dashboard" className="text-sm text-strike-muted underline">
              Limpar
            </a>
          )}
        </form>

        <div className="mb-8 grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 lg:grid-cols-3">
          <StatTile label="Comissão (período filtrado)" value={formatBRL(commission)} />
          <StatTile label="Vendas (total do pedido)" value={formatBRL(revenue)} />
          <StatTile label="Pedidos" value={String(orderCount)} />
          <StatTile label="Ticket médio" value={formatBRL(aov)} />
          <StatTile label="Desconto concedido" value={formatBRL(discountGiven)} />
          <StatTile label="Cliques nos links" value={String(totalClicks)} />
        </div>

        <OrdersTable orders={orders} />
        <Pagination
          pagina={pagina}
          basePath="/dashboard"
          params={{ from: from ? effectiveFrom : undefined, to: to ? effectiveTo : undefined }}
        />

        <h2 className="mb-4 mt-10 text-lg font-bold">Histórico de pagamentos</h2>
        <CommissionHistory meses={commissionHistory} />
      </div>
    </>
  );
}
