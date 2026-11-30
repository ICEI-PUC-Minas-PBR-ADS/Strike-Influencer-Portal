import "server-only";
import { prisma } from "@/lib/prisma";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";

/** Somas de pedidos que contam como receita, por cupom, num intervalo [start, end). */
export interface OrderTotals {
  revenue: number;
  productValue: number;
  discount: number;
  orderCount: number;
}

export const EMPTY_ORDER_TOTALS: OrderTotals = { revenue: 0, productValue: 0, discount: 0, orderCount: 0 };

/**
 * Soma receita, valor de produtos e quantidade de pedidos por cupom, feita no
 * banco (`groupBy`) em vez de carregar cada pedido na memória (TD-02). Cupom
 * sem pedido no intervalo não aparece no mapa: quem consulta usa
 * `EMPTY_ORDER_TOTALS` como padrão.
 */
export async function sumOrdersByCoupon(
  couponIds: string[],
  start: Date,
  end: Date,
): Promise<Map<string, OrderTotals>> {
  if (couponIds.length === 0) return new Map();

  const groups = await prisma.order.groupBy({
    by: ["couponId"],
    where: {
      couponId: { in: couponIds },
      status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
      orderedAt: { gte: start, lt: end },
    },
    _sum: { valueTotal: true, valueProducts: true, valueDiscount: true },
    _count: { _all: true },
  });

  return new Map(
    groups.map((group) => [
      group.couponId!,
      {
        revenue: Number(group._sum.valueTotal ?? 0),
        productValue: Number(group._sum.valueProducts ?? 0),
        discount: Number(group._sum.valueDiscount ?? 0),
        orderCount: group._count._all,
      },
    ]),
  );
}

/**
 * Cliques por influenciador num intervalo [start, end), contados no banco por
 * link e somados por dono do link. Influenciador sem clique não aparece.
 */
export async function countClicksByInfluencer(start: Date, end: Date): Promise<Map<string, number>> {
  const groups = await prisma.clickEvent.groupBy({
    by: ["utmLinkId"],
    where: { clickedAt: { gte: start, lt: end } },
    _count: { _all: true },
  });
  if (groups.length === 0) return new Map();

  const links = await prisma.utmLink.findMany({
    where: { id: { in: groups.map((group) => group.utmLinkId) } },
    select: { id: true, influencerId: true },
  });
  const ownerByLink = new Map(links.map((link) => [link.id, link.influencerId]));

  const clicks = new Map<string, number>();
  for (const group of groups) {
    const influencerId = ownerByLink.get(group.utmLinkId);
    if (!influencerId) continue;
    clicks.set(influencerId, (clicks.get(influencerId) ?? 0) + group._count._all);
  }
  return clicks;
}
