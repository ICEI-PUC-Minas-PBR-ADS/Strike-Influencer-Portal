import {
  CONTENT_STATUS_LABELS,
  CONTENT_TYPE_LABELS,
  type ContentStatusValue,
  type ContentTypeValue,
} from "@/lib/content/labels";

const PILL = "inline-block rounded-full px-2 py-0.5 text-xs font-semibold";

export function ContentTypeBadge({ type }: { type: ContentTypeValue }) {
  return <span className={`${PILL} bg-strike-black text-strike-white`}>{CONTENT_TYPE_LABELS[type]}</span>;
}

/** Modelo (produto) mostrado no conteúdo; conteúdo antigo ou sem vínculo aparece como "Sem modelo informado" (FT-01b). */
export function ContentProductBadge({ title }: { title: string | null | undefined }) {
  if (!title) return <span className={`${PILL} bg-strike-border text-strike-muted`}>Sem modelo informado</span>;
  return <span className={`${PILL} bg-strike-yellow/30 text-strike-black`}>{title}</span>;
}

export function ContentStatusBadge({ status }: { status: ContentStatusValue }) {
  const tone =
    status === "REVIEWED" ? "bg-strike-yellow/30 text-strike-black" : "bg-strike-border text-strike-muted";
  return <span className={`${PILL} ${tone}`}>{CONTENT_STATUS_LABELS[status]}</span>;
}
