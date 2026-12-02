import type { ContentTypeValue } from "@/lib/content/labels";

/**
 * Pontos de conteúdo de um influenciador num período: cada conteúdo
 * CONFERIDO pela equipe (status REVIEWED) vale pontos pelo tipo, pelo esforço
 * de produção. Conteúdo só registrado, ainda aguardando conferência, não conta:
 * a pontuação usa só o que um gestor ou administrador validou.
 *
 * Ajustar aqui se a Strike quiser outra régua (mesmo padrão dos pesos em
 * analytics/score.ts). Função pura, sem Prisma.
 */
export const CONTENT_TYPE_POINTS: Record<ContentTypeValue, number> = {
  REEL: 3,
  POST: 2,
  STORY: 1,
};

/** Contagem de conteúdos conferidos por tipo. */
export type ContentCountsByType = Partial<Record<ContentTypeValue, number>>;

export interface ContentProduction {
  /** Quantidade de conteúdos conferidos no período. */
  count: number;
  /** Soma dos pontos por tipo (CONTENT_TYPE_POINTS). */
  points: number;
}

export const EMPTY_CONTENT_PRODUCTION: ContentProduction = { count: 0, points: 0 };

export function contentProduction(counts: ContentCountsByType): ContentProduction {
  let count = 0;
  let points = 0;
  for (const [type, quantity] of Object.entries(counts) as Array<[ContentTypeValue, number | undefined]>) {
    const q = quantity ?? 0;
    count += q;
    points += q * (CONTENT_TYPE_POINTS[type] ?? 0);
  }
  return { count, points };
}
