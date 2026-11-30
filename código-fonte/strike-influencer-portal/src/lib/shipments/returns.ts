import "server-only";
import { computeRoi, type Roi } from "@/lib/analytics/roi";
import { CONTENT_TYPES, type ContentTypeValue } from "@/lib/content/labels";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";
import { prisma } from "@/lib/prisma";
import { computeShipmentInvestment } from "@/lib/shipments/investment";
import { computeReturnWindow, sumOrdersInWindow } from "@/lib/shipments/returnWindow";

/** Quantos dias após o envio contam como "retorno" daquele envio, quando a tela não pede outro valor. */
export const DEFAULT_RETURN_WINDOW_DAYS = 30;
const MAX_RETURN_WINDOW_DAYS = 365;

/** Lê o parâmetro `windowDays` da URL: inteiro entre 1 e 365; qualquer outra coisa vira o padrão. */
export function resolveReturnWindowDays(param: string | undefined): number {
  const value = Number(param);
  if (!Number.isInteger(value) || value < 1 || value > MAX_RETURN_WINDOW_DAYS) return DEFAULT_RETURN_WINDOW_DAYS;
  return value;
}

interface ShipmentForReturn {
  id: string;
  influencerId: string;
  shippedAt: Date;
  shippingFee: { toString(): string } | number;
  items: Array<{ quantity: number; unitCost: { toString(): string } | number }>;
}

export interface ShipmentReturn {
  /** Falso quando o influenciador não tem cupom mapeado: não há como medir vendas, e o ROI fica nulo. */
  hasCoupon: boolean;
  /** Frete + itens, em reais. */
  investment: number;
  /** Soma do total dos pedidos (mesma base das "Vendas" e do ROI da página de Análises) feitos com o cupom
   * do influenciador dentro da janela. */
  revenue: number;
  orderCount: number;
  /** Nulo quando não há investimento para dividir. */
  roi: Roi | null;
  contentCounts: Record<ContentTypeValue, number>;
  contentTotal: number;
  /** Janela [start, end) usada no cálculo: do início do dia do envio até `windowDays` depois. */
  window: { start: Date; end: Date };
}

function emptyContentCounts(): Record<ContentTypeValue, number> {
  return Object.fromEntries(CONTENT_TYPES.map((type) => [type, 0])) as Record<ContentTypeValue, number>;
}

/**
 * Retorno de vários envios de uma vez, com três consultas no total (cupons, pedidos e conteúdos),
 * independentemente de quantos envios forem: serve a listagem sem uma consulta por linha.
 *
 * Um pedido é atribuído a todo envio do mesmo influenciador cuja janela o contenha. Dois envios
 * próximos para a mesma pessoa contam, portanto, os mesmos pedidos; é "retorno por envio", não
 * uma divisão da receita entre envios.
 */
export async function getShipmentReturnsBatch(
  shipments: ShipmentForReturn[],
  windowDays: number,
): Promise<Map<string, ShipmentReturn>> {
  const result = new Map<string, ShipmentReturn>();
  if (shipments.length === 0) return result;

  const windows = shipments.map((shipment) => ({ shipment, ...computeReturnWindow(shipment.shippedAt, windowDays) }));
  const influencerIds = [...new Set(shipments.map((s) => s.influencerId))];
  const earliestStart = new Date(Math.min(...windows.map((w) => w.start.getTime())));
  const latestEnd = new Date(Math.max(...windows.map((w) => w.end.getTime())));

  const [couponOwners, orders, contentGroups] = await Promise.all([
    prisma.coupon.findMany({ where: { influencerId: { in: influencerIds } }, select: { influencerId: true } }),
    prisma.order.findMany({
      where: {
        coupon: { influencerId: { in: influencerIds } },
        status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
        orderedAt: { gte: earliestStart, lt: latestEnd },
      },
      select: { orderedAt: true, valueTotal: true, coupon: { select: { influencerId: true } } },
    }),
    prisma.contentPost.groupBy({
      by: ["shipmentId", "type"],
      where: { shipmentId: { in: shipments.map((s) => s.id) } },
      _count: { _all: true },
    }),
  ]);

  const influencersWithCoupon = new Set(couponOwners.map((coupon) => coupon.influencerId));
  const contentByShipment = new Map<string, Record<ContentTypeValue, number>>();
  for (const group of contentGroups) {
    if (!group.shipmentId) continue;
    const counts = contentByShipment.get(group.shipmentId) ?? emptyContentCounts();
    counts[group.type] = group._count._all;
    contentByShipment.set(group.shipmentId, counts);
  }

  const ordersForReturn = orders.map((order) => ({
    orderedAt: order.orderedAt,
    valueTotal: order.valueTotal,
    influencerId: order.coupon?.influencerId ?? null,
  }));

  for (const { shipment, start, end } of windows) {
    const { revenue, orderCount } = sumOrdersInWindow(ordersForReturn, shipment.influencerId, { start, end });
    const investment = computeShipmentInvestment(shipment).total;
    const contentCounts = contentByShipment.get(shipment.id) ?? emptyContentCounts();
    const hasCoupon = influencersWithCoupon.has(shipment.influencerId);

    result.set(shipment.id, {
      hasCoupon,
      investment,
      revenue,
      orderCount,
      roi: hasCoupon ? computeRoi(revenue, investment) : null,
      contentCounts,
      contentTotal: Object.values(contentCounts).reduce((sum, n) => sum + n, 0),
      window: { start, end },
    });
  }
  return result;
}

/** Retorno de um único envio (mesma regra do lote). */
export async function getShipmentReturn(shipment: ShipmentForReturn, windowDays: number): Promise<ShipmentReturn> {
  const batch = await getShipmentReturnsBatch([shipment], windowDays);
  return batch.get(shipment.id)!;
}
