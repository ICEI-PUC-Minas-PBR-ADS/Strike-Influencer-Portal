import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { getPeriodRangeBrazil, resolvePeriodParamsBrazil } from "@/lib/dates/dateRanges";
import { formatBRL, formatPercentBR } from "@/lib/shared/format";
import { resolveReturnWindowDays } from "@/lib/shipments/returns";
import { getAdminShipmentRows } from "@/lib/shipments/queries";
import { ShipmentsList } from "@/components/admin/ShipmentsList";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { Pagination } from "@/components/shared/Pagination";
import { PeriodFilterFields } from "@/components/shared/PeriodFilterFields";
import { Button, Input, Select, StatTile } from "@/components/ui";

export default async function AdminShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    period?: string;
    periodKey?: string;
    influencerId?: string;
    collectionId?: string;
    windowDays?: string;
    page?: string;
  }>;
}) {
  const sessao = await verifyAdminSession();

  const {
    period: periodParam,
    periodKey: periodKeyParam,
    influencerId,
    collectionId,
    windowDays: windowDaysParam,
    page,
  } = await searchParams;
  const { period, periodKey } = resolvePeriodParamsBrazil(periodParam, periodKeyParam);
  const { start, end } = getPeriodRangeBrazil(period, periodKey);
  const windowDays = resolveReturnWindowDays(windowDaysParam);

  const [
    {
      influencers,
      collections,
      rows,
      pagina,
      totalShipments,
      totalInvestment,
      totalRevenue,
      totalRoi,
      distinctInfluencers,
    },
    navCounts,
  ] = await Promise.all([
    getAdminShipmentRows({ start, end, influencerId, collectionId, windowDays, page }),
    getAdminNavCounts(),
  ]);

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/shipments/new" className="text-strike-yellow hover:brightness-110">
          + Novo envio
        </Link>
        <AdminNav sessao={sessao} active="/admin/shipments" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-bold">Envios</h1>
          <form method="GET" className="flex flex-wrap items-center gap-2">
            <PeriodFilterFields period={period} periodKey={periodKey} />
            <Select name="influencerId" defaultValue={influencerId ?? ""} className="!w-auto">
              <option value="">Todos os influenciadores</option>
              {influencers.map((inf) => (
                <option key={inf.id} value={inf.id}>
                  {inf.name}
                </option>
              ))}
            </Select>
            <Select name="collectionId" defaultValue={collectionId ?? ""} className="!w-auto">
              <option value="">Todas as coleções</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <label className="flex items-center gap-1 text-xs text-strike-muted" htmlFor="windowDays">
              Retorno em
              <Input
                id="windowDays"
                name="windowDays"
                type="number"
                min={1}
                max={365}
                defaultValue={windowDays}
                className="!w-20"
              />
              dias
            </label>
            <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
              Filtrar
            </Button>
          </form>
        </div>

        <div className="mb-8 flex flex-wrap gap-4">
          <StatTile label="Envios no período" value={String(totalShipments)} />
          <StatTile label="Investimento total" value={formatBRL(totalInvestment)} />
          <StatTile
            label={`Vendas em ${windowDays} dias`}
            value={formatBRL(totalRevenue)}
            hint="Soma das vendas por cupom na janela de cada envio"
          />
          <StatTile
            label="ROI do período"
            value={totalRoi ? formatPercentBR(totalRoi.percent) : "—"}
            hint={`${distinctInfluencers} influenciador${distinctInfluencers === 1 ? "" : "es"} atendido${distinctInfluencers === 1 ? "" : "s"}`}
          />
        </div>

        <ShipmentsList rows={rows} windowDays={windowDays} />
        <Pagination
          pagina={pagina}
          basePath="/admin/shipments"
          params={{ period, periodKey, influencerId, collectionId, windowDays: String(windowDays) }}
        />
        <p className="mt-3 text-xs text-strike-muted">
          As vendas de cada envio são os pedidos com o cupom do influenciador nos {windowDays} dias após a data do envio.
          Dois envios próximos para a mesma pessoa contam os mesmos pedidos.
        </p>
      </div>
    </>
  );
}
