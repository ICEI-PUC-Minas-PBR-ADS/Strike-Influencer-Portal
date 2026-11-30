import Link from "next/link";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { formatBRL, formatDateBR, formatPercentBR } from "@/lib/shared/format";
import type { getAdminShipmentRows } from "@/lib/shipments/queries";

type DadosDaListagem = Awaited<ReturnType<typeof getAdminShipmentRows>>;
type Linha = DadosDaListagem["rows"][number];

/**
 * Listagem de envios do /admin/shipments (FE-07 + AR-07 etapa 5): tabela no
 * desktop, cards no mobile, mesmos dados e ações — só CSS decide.
 */
export function ShipmentsList({ rows, windowDays }: { rows: Linha[]; windowDays: number }) {
  return (
    <>
      {/* Desktop: tabela */}
      <div className="hidden overflow-x-auto rounded-lg border border-strike-border bg-strike-white md:block">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
              <th className="px-3 py-3">Data</th>
              <th className="px-3 py-3">Influenciador</th>
              <th className="px-3 py-3">Coleção</th>
              <th className="px-3 py-3">Itens</th>
              <th className="px-3 py-3">Investimento</th>
              <th className="px-3 py-3">Vendas ({windowDays} d)</th>
              <th className="px-3 py-3">ROI</th>
              <th className="px-3 py-3">Conteúdos</th>
              <th className="px-3 py-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((linha) => (
              <tr key={linha.shipment.id} className="border-b border-strike-border last:border-0 align-top">
                <td className="px-3 py-3 whitespace-nowrap">
                  <LinkDaData linha={linha} windowDays={windowDays} />
                </td>
                <td className="px-3 py-3 font-medium">{linha.shipment.influencer.name}</td>
                <td className="px-3 py-3 text-strike-muted">{linha.shipment.collection?.name ?? "—"}</td>
                <td className="px-3 py-3 text-strike-muted">{descreveItens(linha)}</td>
                <td className="px-3 py-3 font-semibold">{formatBRL(linha.total)}</td>
                <td className="px-3 py-3">
                  <Vendas linha={linha} />
                </td>
                <td className="px-3 py-3">
                  <Roi linha={linha} />
                </td>
                <td className="px-3 py-3">{linha.shipmentReturn.contentTotal}</td>
                <td className="px-3 py-3">
                  <Acoes linha={linha} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-strike-muted">
                  Nenhum envio no período selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {rows.map((linha) => (
          <div key={linha.shipment.id} className="rounded-lg border border-strike-border bg-strike-white p-4">
            <div className="flex items-baseline justify-between gap-2">
              <LinkDaData linha={linha} windowDays={windowDays} />
              <span className="font-medium">{linha.shipment.influencer.name}</span>
            </div>
            <p className="mt-1 text-xs text-strike-muted">
              {linha.shipment.collection?.name ?? "Sem coleção"} · {descreveItens(linha)}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Investimento</dt>
                <dd className="font-semibold">{formatBRL(linha.total)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Vendas ({windowDays} d)</dt>
                <dd>
                  <Vendas linha={linha} />
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">ROI</dt>
                <dd>
                  <Roi linha={linha} />
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Conteúdos</dt>
                <dd>{linha.shipmentReturn.contentTotal}</dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-strike-border pt-3">
              <Acoes linha={linha} />
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="rounded-lg border border-strike-border bg-strike-white p-6 text-center text-strike-muted">
            Nenhum envio no período selecionado.
          </div>
        )}
      </div>
    </>
  );
}

function descreveItens(linha: Linha): string {
  return linha.shipment.items.map((item) => `${item.quantity}× ${item.product.title}`).join(", ");
}

function LinkDaData({ linha, windowDays }: { linha: Linha; windowDays: number }) {
  return (
    <Link
      href={`/admin/shipments/${linha.shipment.id}?windowDays=${windowDays}`}
      className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2 hover:text-strike-muted"
    >
      {formatDateBR(linha.shipment.shippedAt)}
    </Link>
  );
}

function Vendas({ linha }: { linha: Linha }) {
  const retorno = linha.shipmentReturn;
  if (!retorno.hasCoupon) {
    return (
      <span className="text-strike-muted" title="Influenciador sem cupom">
        —
      </span>
    );
  }
  return (
    <>
      {formatBRL(retorno.revenue)}
      <div className="text-xs text-strike-muted">
        {retorno.orderCount} pedido{retorno.orderCount === 1 ? "" : "s"}
      </div>
    </>
  );
}

function Roi({ linha }: { linha: Linha }) {
  const { roi } = linha.shipmentReturn;
  return roi ? <>{formatPercentBR(roi.percent)}</> : <span className="text-strike-muted">—</span>;
}

function Acoes({ linha }: { linha: Linha }) {
  return (
    <div className="flex items-center gap-3 whitespace-nowrap">
      <Link href={`/admin/shipments/${linha.shipment.id}/edit`} className="underline">
        Editar
      </Link>
      <ConfirmButton
        action={`/api/admin/shipments/${linha.shipment.id}/delete`}
        confirmText="Excluir este envio?"
        className="px-2 py-1 text-xs"
      >
        Excluir
      </ConfirmButton>
    </div>
  );
}
