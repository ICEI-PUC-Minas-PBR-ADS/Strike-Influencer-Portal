/**
 * Valores e rótulos dos enums de conteúdo. Este módulo não importa o client Prisma,
 * para poder ser usado em componentes e no navegador; os valores espelham
 * ContentType, ContentNetwork e ContentStatus de prisma/schema.prisma.
 */
export const CONTENT_TYPES = ["POST", "STORY", "REEL"] as const;
export type ContentTypeValue = (typeof CONTENT_TYPES)[number];

export const CONTENT_NETWORKS = ["INSTAGRAM", "TIKTOK", "OTHER"] as const;
export type ContentNetworkValue = (typeof CONTENT_NETWORKS)[number];

export const CONTENT_STATUSES = ["PENDING_REVIEW", "REVIEWED"] as const;
export type ContentStatusValue = (typeof CONTENT_STATUSES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentTypeValue, string> = {
  POST: "Post",
  STORY: "Story",
  REEL: "Reel",
};

/** Plural em minúsculas, para resumos como "2 posts · 1 reel". */
export const CONTENT_TYPE_LABELS_PLURAL: Record<ContentTypeValue, string> = {
  POST: "posts",
  STORY: "stories",
  REEL: "reels",
};

export const CONTENT_NETWORK_LABELS: Record<ContentNetworkValue, string> = {
  INSTAGRAM: "Instagram",
  TIKTOK: "TikTok",
  OTHER: "Outra rede",
};

export const CONTENT_STATUS_LABELS: Record<ContentStatusValue, string> = {
  PENDING_REVIEW: "Aguardando conferência",
  REVIEWED: "Conferido",
};

/** Resume contagens por tipo em texto: `{ POST: 2, REEL: 1 }` vira "2 posts · 1 reel". Vazio quando não há nada. */
export function summarizeContentCounts(counts: Partial<Record<ContentTypeValue, number>>): string {
  return CONTENT_TYPES.filter((type) => (counts[type] ?? 0) > 0)
    .map((type) => {
      const count = counts[type] ?? 0;
      const label = count === 1 ? CONTENT_TYPE_LABELS[type].toLowerCase() : CONTENT_TYPE_LABELS_PLURAL[type];
      return `${count} ${label}`;
    })
    .join(" · ");
}
