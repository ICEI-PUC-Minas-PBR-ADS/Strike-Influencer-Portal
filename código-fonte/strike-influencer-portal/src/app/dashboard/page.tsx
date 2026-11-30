import { verifyInfluencerSession } from "@/lib/auth/dal";
import { getInfluencerDashboardData } from "@/lib/influencers/queries";
import { COMMISSION_RATE } from "@/lib/influencers/commission";
import { Button, Input, Label, StatTile } from "@/components/ui";
import { formatBRL } from "@/lib/shared/format";
import { OrdersTable } from "@/components/dashboard/OrdersTable";
import { CommissionHistory } from "@/components/dashboard/CommissionHistory";
import { Pagination } from "@/components/shared/Pagination";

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
    isCommissionPaid,
    commissionHistory,
    totalClicks,
  } = await getInfluencerDashboardData(session.influencerId, from, to, page);

  const monthName = monthStart.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <>
      <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <h1 className="mb-1 text-2xl font-bold">Olá, {influencer.name}</h1>
        <p className="mb-6 text-sm text-strike-muted">
          Cupom: <span className="font-semibold text-strike-black">{influencer.coupon?.code ?? "—"}</span>
        </p>

        <div className="mb-8 rounded-lg bg-strike-black p-6 text-strike-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium uppercase tracking-wide text-white/60 capitalize">
              Sua comissão em {monthName}
            </div>
            {monthCommission > 0 && (
              <span
                className={
                  isCommissionPaid
                    ? "rounded-full bg-strike-yellow/30 px-2 py-0.5 text-xs font-semibold text-strike-yellow"
                    : "rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/60"
                }
              >
                {isCommissionPaid ? "Pago" : "Pagamento pendente"}
              </span>
            )}
          </div>
          <div className="mt-1 text-4xl font-black text-strike-yellow">
            {formatBRL(monthCommission)}
          </div>
          <div className="mt-2 text-xs text-white/60">
            {(COMMISSION_RATE * 100).toFixed(0)}% sobre {formatBRL(monthProductValue)} em produtos
            vendidos — frete, impostos e parcelamento não entram na conta
          </div>
        </div>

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

        <div className="mb-8 flex flex-wrap gap-4">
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
