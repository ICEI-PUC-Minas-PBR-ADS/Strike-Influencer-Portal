import { CONTENT_NETWORK_LABELS, CONTENT_TYPE_LABELS, type ContentNetworkValue, type ContentTypeValue } from "@/lib/content/labels";
import { formatDateBR } from "@/lib/shared/format";

/** Texto curto que identifica um conteúdo no histórico de ações, ex.: "Reel · Instagram · 05/10/2026". */
export function describeContentPost(post: {
  type: ContentTypeValue;
  network: ContentNetworkValue;
  publishedAt: Date;
}): string {
  return `${CONTENT_TYPE_LABELS[post.type]} · ${CONTENT_NETWORK_LABELS[post.network]} · ${formatDateBR(post.publishedAt)}`;
}
