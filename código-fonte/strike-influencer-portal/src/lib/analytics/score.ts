import type { Roi } from "@/lib/analytics/roi";

/**
 * Pesos da pontuação "melhor geral" (AR-05, função pura). Receita e ROI
 * dominam porque são o que o programa existe para produzir; pedidos e
 * conversão clique→pedido completam o quadro. Ajustar aqui se as prioridades
 * da Strike mudarem — mesmo padrão de COMMISSION_RATE em influencers/commission.ts.
 */
export const SCORE_WEIGHT_REVENUE = 0.35;
export const SCORE_WEIGHT_ROI = 0.3;
export const SCORE_WEIGHT_ORDERS = 0.2;
export const SCORE_WEIGHT_CONVERSION = 0.15;

export interface ScoreBreakdown {
  /** Cada um de 0 a 100, normalizado contra o restante do conjunto no período. */
  revenue: number;
  orders: number;
  roi: number | null;
  conversion: number | null;
}

/** O que a pontuação precisa de cada linha. */
export interface ScoreInput {
  revenue: number;
  orderCount: number;
  roi: Roi | null;
  conversionRate: number | null;
}

export interface Scored {
  /** Pontuação composta de 0 a 100, ou nulo quando há um influenciador só (não há com quem comparar). */
  score: number | null;
  scoreBreakdown: ScoreBreakdown | null;
}

function minMaxNormalize(values: number[]): (value: number) => number {
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max === min) return () => (max === 0 ? 0 : 1);
  return (value: number) => (value - min) / (max - min);
}

/**
 * Preenche `score`/`scoreBreakdown` em cada linha por normalização min-max
 * contra o restante do conjunto. Quem não tem ROI ou conversão (sem envios /
 * sem cliques ainda) tem o peso desse termo redistribuído proporcionalmente
 * entre os termos que tem, em vez de pontuar zero.
 */
export function withPerformanceScore<T extends ScoreInput>(rows: T[]): Array<T & Scored> {
  if (rows.length < 2) return rows.map((r) => ({ ...r, score: null, scoreBreakdown: null }));

  const normRevenue = minMaxNormalize(rows.map((r) => r.revenue));
  const normOrders = minMaxNormalize(rows.map((r) => r.orderCount));

  const roiValues = rows.filter((r) => r.roi !== null).map((r) => r.roi!.ratio);
  const normRoi = roiValues.length > 0 ? minMaxNormalize(roiValues) : null;

  const conversionValues = rows.filter((r) => r.conversionRate !== null).map((r) => r.conversionRate!);
  const normConversion = conversionValues.length > 0 ? minMaxNormalize(conversionValues) : null;

  return rows.map((row) => {
    const roiScore = normRoi && row.roi !== null ? normRoi(row.roi.ratio) * 100 : null;
    const conversionScore =
      normConversion && row.conversionRate !== null ? normConversion(row.conversionRate) * 100 : null;

    const terms: Array<{ weight: number; value: number }> = [
      { weight: SCORE_WEIGHT_REVENUE, value: normRevenue(row.revenue) },
      { weight: SCORE_WEIGHT_ORDERS, value: normOrders(row.orderCount) },
    ];
    if (roiScore !== null) terms.push({ weight: SCORE_WEIGHT_ROI, value: roiScore / 100 });
    if (conversionScore !== null) terms.push({ weight: SCORE_WEIGHT_CONVERSION, value: conversionScore / 100 });

    const totalWeight = terms.reduce((sum, t) => sum + t.weight, 0);
    const score = terms.reduce((sum, t) => sum + t.weight * t.value, 0) / totalWeight;

    return {
      ...row,
      score: score * 100,
      scoreBreakdown: {
        revenue: normRevenue(row.revenue) * 100,
        orders: normOrders(row.orderCount) * 100,
        roi: roiScore,
        conversion: conversionScore,
      },
    };
  });
}
