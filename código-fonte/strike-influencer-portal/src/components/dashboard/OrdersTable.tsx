import { calculateCommission } from "@/lib/influencers/commission";
import { countsAsRevenue, statusLabelPt } from "@/lib/orders/orderStatus";
import { formatBRL, formatDateBR } from "@/lib/shared/format";

interface PedidoExibido {
  id: string;
  orderedAt: Date;
  status: string;
  valueProducts: { toString(): string } | number | null;
  /** Taxa de comissão do mês do pedido, em pontos-base (padrão de 5% se ausente). */
  taxaPontosBase?: number;
}

/**
 * Pedidos do período no painel do influenciador (FE-07 + AR-07 etapa 5):
 * tabela no desktop, cards no mobile — mesmos dados, só CSS decide.
 */
export function OrdersTable({ orders }: { orders: PedidoExibido[] }) {
  const comissaoDe = (pedido: PedidoExibido) =>
    countsAsRevenue(pedido.status)
      ? formatBRL(calculateCommission(Number(pedido.valueProducts ?? 0), pedido.taxaPontosBase))
      : "—";

  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-strike-border bg-strike-white md:block">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Valor dos produtos</th>
              <th className="px-4 py-3">Comissão</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((pedido) => (
              <tr key={pedido.id} className="border-b border-strike-border last:border-0">
                <td className="px-4 py-3">{formatDateBR(pedido.orderedAt)}</td>
                <td className="px-4 py-3">{statusLabelPt(pedido.status)}</td>
                <td className="px-4 py-3">{formatBRL(Number(pedido.valueProducts ?? 0))}</td>
                <td className="px-4 py-3 font-medium">{comissaoDe(pedido)}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-strike-muted">
                  Nenhum pedido neste período.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        {orders.map((pedido) => (
          <div key={pedido.id} className="rounded-lg border border-strike-border bg-strike-white p-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{formatDateBR(pedido.orderedAt)}</span>
              <span className="text-strike-muted">{statusLabelPt(pedido.status)}</span>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-4">
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Produtos</dt>
                <dd>{formatBRL(Number(pedido.valueProducts ?? 0))}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Comissão</dt>
                <dd className="font-medium">{comissaoDe(pedido)}</dd>
              </div>
            </dl>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="rounded-lg border border-strike-border bg-strike-white p-6 text-center text-strike-muted">
            Nenhum pedido neste período.
          </div>
        )}
      </div>
    </>
  );
}
