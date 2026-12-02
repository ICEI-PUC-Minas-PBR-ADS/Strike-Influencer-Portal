import { GOAL_STATUS_LABELS, type GoalProgress, type GoalStatus } from "@/lib/goals/goals";

const PILL = "inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold";

const PILL_TONE: Record<GoalStatus, string> = {
  SEM_META: "bg-strike-border text-strike-muted",
  BATIDA: "bg-strike-yellow text-strike-black",
  NO_RITMO: "bg-strike-black text-strike-white",
  ABAIXO_DO_RITMO: "bg-strike-danger/15 text-strike-danger",
  NAO_BATIDA: "bg-strike-danger/15 text-strike-danger",
};

/** Trilho: um passo mais claro do mesmo tom da barra, para a situação ler na barra inteira. */
const TRACK_TONE: Record<GoalStatus, string> = {
  SEM_META: "bg-strike-border",
  BATIDA: "bg-strike-yellow/25",
  NO_RITMO: "bg-chart-grid",
  ABAIXO_DO_RITMO: "bg-strike-danger/15",
  NAO_BATIDA: "bg-strike-danger/15",
};

const BAR_TONE: Record<GoalStatus, string> = {
  SEM_META: "bg-strike-border",
  BATIDA: "bg-strike-yellow",
  NO_RITMO: "bg-strike-black",
  ABAIXO_DO_RITMO: "bg-strike-danger",
  NAO_BATIDA: "bg-strike-danger",
};

export function GoalStatusBadge({ status }: { status: GoalStatus }) {
  return <span className={`${PILL} ${PILL_TONE[status]}`}>{GOAL_STATUS_LABELS[status]}</span>;
}

/**
 * Barra de progresso de uma meta: "R$ 820,00 de R$ 1.500,00 (55%)", a barra
 * (cheia em 100%, mesmo quando passa) e a situação por extenso, para não
 * depender só da cor.
 */
export function GoalProgressBar({
  progress,
  formatar,
  rotulo,
}: {
  progress: GoalProgress;
  formatar: (valor: number) => string;
  rotulo?: string;
}) {
  const semMeta = progress.target === null;
  const largura = semMeta ? 0 : Math.min(progress.ratio ?? 0, 1) * 100;
  return (
    <div className="min-w-[180px]">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span>
          {rotulo && <span className="mr-1.5 text-[13px] font-medium text-strike-muted">{rotulo}</span>}
          <span className="font-semibold">{formatar(progress.actual)}</span>
          {!semMeta && (
            <span className="text-strike-muted">
              {" "}
              de {formatar(progress.target!)} ({Math.round((progress.ratio ?? 0) * 100)}%)
            </span>
          )}
        </span>
        <GoalStatusBadge status={progress.status} />
      </div>
      <div
        className={`h-2 w-full overflow-hidden rounded-full ${TRACK_TONE[progress.status]}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(largura)}
        aria-label={rotulo ? `Progresso da meta de ${rotulo.toLowerCase()}` : "Progresso da meta"}
      >
        <div className={`h-full rounded-full ${BAR_TONE[progress.status]}`} style={{ width: `${largura}%` }} />
      </div>
    </div>
  );
}
