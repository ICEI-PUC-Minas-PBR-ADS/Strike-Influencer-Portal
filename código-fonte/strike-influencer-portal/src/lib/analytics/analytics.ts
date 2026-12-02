import "server-only";
import { prisma } from "@/lib/prisma";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";
import { calculateCommission } from "@/lib/influencers/commission";
import { comissoesNoPeriodo } from "@/lib/influencers/commissionRates";
import { computeRoi, type Roi } from "@/lib/analytics/roi";
import { type ScoreBreakdown, withPerformanceScore } from "@/lib/analytics/score";
import {
  type ContentCountsByType,
  type ContentProduction,
  contentProduction,
  EMPTY_CONTENT_PRODUCTION,
} from "@/lib/analytics/contentPoints";
import {
  countClicksByInfluencer,
  EMPTY_ORDER_TOTALS,
  type OrderTotals,
  sumOrdersByCoupon,
} from "@/lib/orders/aggregates";

export interface InfluencerPeriodMetrics {
  influencerId: string;
  name: string;
  email: string;
  couponCode: string | null;
  status: "ACTIVE" | "INACTIVE";
  revenue: number;
  orderCount: number;
  averageOrderValue: number;
  productValue: number;
  commission: number;
  clicks: number;
  /** Pedidos / cliques; nulo quando não há clique para dividir. */
  conversionRate: number | null;
  /** Conteúdos conferidos pela equipe com data de publicação no período. */
  contentCount: number;
  /** Pontos desses conteúdos por tipo (analytics/contentPoints.ts); entra na pontuação. */
  contentPoints: number;
}

/** O que a montagem das métricas precisa saber de cada influenciador. */
export interface InfluencerForMetrics {
  id: string;
  name: string;
  email: string;
  status: string;
  coupon: { id: string; code: string } | null;
}

/**
 * Monta a linha de métricas de cada influenciador a partir das somas já
 * feitas no banco. Pura: é o que os testes unitários cobrem.
 */
export function buildInfluencerMetrics(
  influencers: InfluencerForMetrics[],
  ordersByCoupon: Map<string, OrderTotals>,
  clicksByInfluencer: Map<string, number>,
  contentByInfluencer: Map<string, ContentProduction> = new Map(),
  /** Comissão já calculada com a taxa de cada influenciador; sem ela, vale a taxa padrão. */
  commissionByInfluencer?: Map<string, number>,
): InfluencerPeriodMetrics[] {
  return influencers.map((influencer) => {
    const totals = (influencer.coupon && ordersByCoupon.get(influencer.coupon.id)) ?? EMPTY_ORDER_TOTALS;
    const { revenue, productValue, orderCount } = totals;
    const clicks = clicksByInfluencer.get(influencer.id) ?? 0;
    const content = contentByInfluencer.get(influencer.id) ?? EMPTY_CONTENT_PRODUCTION;

    return {
      influencerId: influencer.id,
      name: influencer.name,
      email: influencer.email,
      couponCode: influencer.coupon?.code ?? null,
      // A consulta exclui PENDING, então só ACTIVE/INACTIVE chegam aqui.
      status: influencer.status as "ACTIVE" | "INACTIVE",
      revenue,
      orderCount,
      averageOrderValue: orderCount > 0 ? revenue / orderCount : 0,
      productValue,
      commission: commissionByInfluencer?.get(influencer.id) ?? calculateCommission(productValue),
      clicks,
      conversionRate: clicks > 0 ? orderCount / clicks : null,
      contentCount: content.count,
      contentPoints: content.points,
    };
  });
}

/**
 * Produção de conteúdo por influenciador em [start, end): só conteúdos
 * CONFERIDOS pela equipe (status REVIEWED), pela data de publicação, contados
 * por tipo no banco e convertidos em pontos (analytics/contentPoints.ts).
 */
export async function getReviewedContentForPeriod(
  start: Date,
  end: Date,
): Promise<Map<string, ContentProduction>> {
  const groups = await prisma.contentPost.groupBy({
    by: ["influencerId", "type"],
    where: { status: "REVIEWED", publishedAt: { gte: start, lt: end } },
    _count: { _all: true },
  });
  const countsByInfluencer = new Map<string, ContentCountsByType>();
  for (const group of groups) {
    const counts = countsByInfluencer.get(group.influencerId) ?? {};
    counts[group.type] = (counts[group.type] ?? 0) + group._count._all;
    countsByInfluencer.set(group.influencerId, counts);
  }
  return new Map(
    [...countsByInfluencer].map(([influencerId, counts]) => [influencerId, contentProduction(counts)]),
  );
}

/**
 * Métricas de vendas, comissão, cliques e conteúdo conferido por influenciador em [start, end).
 * As somas vêm agregadas do banco (TD-02); aqui só se junta tudo por influenciador.
 */
export async function getInfluencerMetricsForPeriod(
  start: Date,
  end: Date,
): Promise<InfluencerPeriodMetrics[]> {
  const influencers = await prisma.influencer.findMany({
    where: { status: { not: "PENDING" } },
    // Ordem fixa: a tela ordena por métrica e os empates ficam por nome, não ao acaso.
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, status: true, coupon: { select: { id: true, code: true } } },
  });

  const [ordersByCoupon, clicksByInfluencer, contentByInfluencer] = await Promise.all([
    sumOrdersByCoupon(
      influencers.flatMap((influencer) => (influencer.coupon ? [influencer.coupon.id] : [])),
      start,
      end,
    ),
    countClicksByInfluencer(start, end),
    getReviewedContentForPeriod(start, end),
  ]);

  // Comissão com a taxa de cada influenciador em cada mês do período.
  const commissionByInfluencer = await comissoesNoPeriodo(
    influencers.map((influencer) => ({ id: influencer.id, couponId: influencer.coupon?.id ?? null })),
    start,
    end,
    new Map([...ordersByCoupon].map(([couponId, totals]) => [couponId, totals.productValue])),
  );

  return buildInfluencerMetrics(
    influencers,
    ordersByCoupon,
    clicksByInfluencer,
    contentByInfluencer,
    commissionByInfluencer,
  );
}

/** Receita do programa inteiro (todos os influenciadores) em [start, end) — alimenta o gráfico de tendência. */
export async function getProgramRevenueForPeriod(start: Date, end: Date): Promise<number> {
  const result = await prisma.order.aggregate({
    where: {
      couponId: { not: null },
      status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
      orderedAt: { gte: start, lt: end },
    },
    _sum: { valueTotal: true },
  });
  return Number(result._sum.valueTotal ?? 0);
}

interface InfluencerShipmentInvestment {
  investment: number;
  shipmentCount: number;
}

/**
 * Custo dos envios por influenciador (frete + itens) para envios feitos em [start, end).
 * Frete e quantidade de envios vêm de um `groupBy`; o custo dos itens (quantidade × custo
 * unitário) exige multiplicação, que o `groupBy` não faz, então vem de uma consulta SQL
 * agrupada. Mesma conta de `computeShipmentInvestment`, feita no banco (TD-02).
 */
export async function getShipmentInvestmentForPeriod(
  start: Date,
  end: Date,
): Promise<Map<string, InfluencerShipmentInvestment>> {
  const [shipments, itemCosts] = await Promise.all([
    prisma.shipment.groupBy({
      by: ["influencerId"],
      where: { shippedAt: { gte: start, lt: end } },
      _sum: { shippingFee: true },
      _count: { _all: true },
    }),
    prisma.$queryRaw<Array<{ influencerId: string; itemsCost: unknown }>>`
      SELECT s."influencerId", SUM(si."quantity" * si."unitCost") AS "itemsCost"
      FROM "ShipmentItem" si
      JOIN "Shipment" s ON s."id" = si."shipmentId"
      WHERE s."shippedAt" >= ${start} AND s."shippedAt" < ${end}
      GROUP BY s."influencerId"
    `,
  ]);

  const itemsCostByInfluencer = new Map(itemCosts.map((row) => [row.influencerId, Number(row.itemsCost ?? 0)]));
  const map = new Map<string, InfluencerShipmentInvestment>();
  for (const group of shipments) {
    map.set(group.influencerId, {
      investment: Number(group._sum.shippingFee ?? 0) + (itemsCostByInfluencer.get(group.influencerId) ?? 0),
      shipmentCount: group._count._all,
    });
  }
  return map;
}

export interface InfluencerFullMetrics extends InfluencerPeriodMetrics {
  investment: number;
  shipmentCount: number;
  roi: Roi | null;
  /** Pontuação composta de 0 a 100, ou nulo se há um influenciador só para comparar. */
  score: number | null;
  scoreBreakdown: ScoreBreakdown | null;
}

/** Vendas + ROI + pontuação composta de cada influenciador em [start, end). */
export async function getInfluencerFullMetricsForPeriod(
  start: Date,
  end: Date,
): Promise<InfluencerFullMetrics[]> {
  const [metrics, investments] = await Promise.all([
    getInfluencerMetricsForPeriod(start, end),
    getShipmentInvestmentForPeriod(start, end),
  ]);

  const rows = metrics.map((metric) => {
    const inv = investments.get(metric.influencerId);
    const investment = inv?.investment ?? 0;
    return {
      ...metric,
      investment,
      shipmentCount: inv?.shipmentCount ?? 0,
      roi: computeRoi(metric.revenue, investment),
    };
  });

  return withPerformanceScore(rows);
}

/**
 * Pedidos com cupom que deixaram de contar como venda dentro de [start, end)
 * (cancelamento, estorno ou chargeback depois de valer): quantidade e valor.
 * Alimenta o ponto de atenção "estornos no período" das Análises.
 */
export async function getReversalsForPeriod(start: Date, end: Date): Promise<{ quantidade: number; valor: number }> {
  const result = await prisma.order.aggregate({
    where: { couponId: { not: null }, reversedAt: { gte: start, lt: end } },
    _count: { _all: true },
    _sum: { valueTotal: true },
  });
  return { quantidade: result._count._all, valor: Number(result._sum.valueTotal ?? 0) };
}
