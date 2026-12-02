import { PROSPECT_STAGE_LABELS, type ProspectStageValue } from "@/lib/prospects/prospects";

const PILL = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide";

/** Uma cor por etapa, na ordem do funil: osso, carbono, âmbar, verde; descartado em cinza. */
const TONE: Record<ProspectStageValue, string> = {
  IDENTIFIED: "bg-strike-bone text-strike-black",
  CONTACTED: "bg-strike-black text-strike-white",
  NEGOTIATING: "bg-[#fcefd6] text-[#7a4a00]",
  CLOSED: "bg-[#e3f4ea] text-[#00662a]",
  DISCARDED: "bg-[#ecebe6] text-[#4a4a4a]",
};

/** Faixa no topo dos blocos de etapa da Prospecção, nas mesmas cores dos chips. */
export const STAGE_FAIXA: Record<ProspectStageValue, string> = {
  IDENTIFIED: "!border-t-[#c9c1a8]",
  CONTACTED: "!border-t-strike-black",
  NEGOTIATING: "!border-t-strike-yellow",
  CLOSED: "!border-t-[#00a341]",
  DISCARDED: "!border-t-[#8a8a8a]",
};

export function ProspectStageBadge({ stage }: { stage: ProspectStageValue }) {
  return <span className={`${PILL} ${TONE[stage]}`}>{PROSPECT_STAGE_LABELS[stage]}</span>;
}
