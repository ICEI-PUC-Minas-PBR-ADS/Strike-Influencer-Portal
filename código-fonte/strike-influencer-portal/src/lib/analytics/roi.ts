/**
 * Retorno sobre o investimento (AR-05): função pura, sem Prisma nem `next/*`.
 * É a única definição de ROI do sistema — Análises, listagem de envios e
 * detalhe do envio usam esta função.
 */
export interface Roi {
  /** Receita gerada por unidade investida: 4,2 significa R$ 4,20 de volta por R$ 1 gasto. */
  ratio: number;
  /** (receita - investimento) / investimento × 100. */
  percent: number;
}

/** Nulo quando não há investimento para dividir — "sem dado", não "0% de ROI". */
export function computeRoi(revenue: number, investment: number): Roi | null {
  if (investment <= 0) return null;
  return { ratio: revenue / investment, percent: ((revenue - investment) / investment) * 100 };
}
