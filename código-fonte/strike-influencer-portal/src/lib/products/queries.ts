import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";
import {
  buildProductPerformance,
  type ProductPerformanceRow,
  type SalesByModel,
  type VideosByModel,
} from "@/lib/products/performance";

/** Tipo de conteúdo que conta como vídeo (seção 10 da spec: reel; confirmar com o grupo). */
const VIDEO_CONTENT_TYPES = ["REEL"] as const;

/**
 * Vendas por modelo do cupom do influenciador em [start, end), agregadas no
 * banco (FT-01c): unidades e valor dos itens por título, todas as variações
 * juntas. Pedido sem itens (antigo, sem backfill) simplesmente não contribui.
 */
async function getSalesByModel(couponId: string, start: Date, end: Date): Promise<SalesByModel[]> {
  const rows = await prisma.$queryRaw<Array<{ title: string; units: number; itemsValue: unknown }>>`
    SELECT oi."title",
           SUM(oi."quantity")::int AS "units",
           SUM(oi."quantity" * oi."unitValue") AS "itemsValue"
    FROM "OrderItem" oi
    JOIN "Order" o ON o."id" = oi."orderId"
    WHERE o."couponId" = ${couponId}
      AND o."status" NOT IN (${Prisma.join(EXCLUDED_FROM_REVENUE_STATUSES)})
      AND o."orderedAt" >= ${start} AND o."orderedAt" < ${end}
    GROUP BY oi."title"
  `;
  return rows.map((row) => ({ title: row.title, units: row.units, itemsValue: Number(row.itemsValue ?? 0) }));
}

/** Vídeos do influenciador por modelo em [start, end), pela data de publicação. */
async function getVideosByModel(influencerId: string, start: Date, end: Date): Promise<VideosByModel[]> {
  const groups = await prisma.contentPost.groupBy({
    by: ["productId"],
    where: {
      influencerId,
      type: { in: [...VIDEO_CONTENT_TYPES] },
      publishedAt: { gte: start, lt: end },
    },
    _count: { _all: true },
  });
  if (groups.length === 0) return [];

  const productIds = groups.flatMap((group) => (group.productId ? [group.productId] : []));
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, title: true },
  });
  const titleById = new Map(products.map((product) => [product.id, product.title]));

  return groups.map((group) => ({
    productId: group.productId,
    title: group.productId ? (titleById.get(group.productId) ?? null) : null,
    videos: group._count._all,
  }));
}

/**
 * Desempenho por modelo do influenciador da sessão em [start, end): vendas do
 * cupom + vídeos, escopado ao influenciador (nunca vê dados de outro).
 * Sem cupom, só os vídeos aparecem.
 */
export async function getProductPerformance(
  influencerId: string,
  start: Date,
  end: Date,
): Promise<ProductPerformanceRow[]> {
  const coupon = await prisma.coupon.findUnique({ where: { influencerId }, select: { id: true } });
  const [sales, videos] = await Promise.all([
    coupon ? getSalesByModel(coupon.id, start, end) : Promise.resolve([]),
    getVideosByModel(influencerId, start, end),
  ]);
  return buildProductPerformance(sales, videos);
}

/**
 * Total de unidades dos pedidos válidos do cupom no período, direto dos
 * itens — para a tela (e os testes) conferirem que a tabela fecha.
 */
export async function getTotalUnitsSold(influencerId: string, start: Date, end: Date): Promise<number> {
  const coupon = await prisma.coupon.findUnique({ where: { influencerId }, select: { id: true } });
  if (!coupon) return 0;
  const result = await prisma.orderItem.aggregate({
    where: {
      order: {
        couponId: coupon.id,
        status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
        orderedAt: { gte: start, lt: end },
      },
    },
    _sum: { quantity: true },
  });
  return result._sum.quantity ?? 0;
}
