import { getMonthRangeBrazil } from "@/lib/dates/dateRanges";
import { formatBRL } from "@/lib/shared/format";

/**
 * Metas mensais dos influenciadores: regras puras (sem banco), cobertas pelos
 * testes unitários. As metas acompanham duas medidas do mês:
 *
 * - vendas em R$ (total dos pedidos válidos do cupom, a mesma base das Análises);
 * - quantidade de conteúdos CONFERIDOS pela equipe, pela data de publicação.
 *
 * Há uma meta PADRÃO para todos e um AJUSTE opcional por influenciador. Cada
 * linha guardada tem um mês ("AAAA-MM") e vale desse mês em diante, até a
 * próxima linha: mudar a meta em outubro não reescreve setembro.
 *
 * Bater a meta é só acompanhamento: a comissão continua a mesma.
 */

/** Meta de cada medida no mês; nulo (ou zero) = sem meta daquela medida. */
export interface GoalTargets {
  revenue: number | null;
  content: number | null;
}

/** Uma linha de meta guardada (padrão ou ajuste), já com números. */
export interface GoalRecord {
  month: string;
  revenueTarget: number | null;
  contentTarget: number | null;
}

/** A linha que vale em `month`: a de maior mês que não passa de `month`. */
export function vigenteEm<T extends { month: string }>(linhas: readonly T[], month: string): T | undefined {
  let melhor: T | undefined;
  for (const linha of linhas) {
    if (linha.month <= month && (!melhor || linha.month > melhor.month)) melhor = linha;
  }
  return melhor;
}

/**
 * Meta de um influenciador em `month`. Em cada medida, o ajuste dele vigente
 * vence quando preenchido (zero inclusive, que quer dizer "sem meta para ele");
 * vazio segue a meta padrão vigente.
 */
export function resolveTargets(
  padroes: readonly GoalRecord[],
  ajustes: readonly GoalRecord[],
  month: string,
): { targets: GoalTargets; ajustada: { revenue: boolean; content: boolean } } {
  const padrao = vigenteEm(padroes, month);
  const ajuste = vigenteEm(ajustes, month);
  const revenueAjustada = ajuste?.revenueTarget != null;
  const contentAjustada = ajuste?.contentTarget != null;
  return {
    targets: {
      revenue: revenueAjustada ? ajuste!.revenueTarget : (padrao?.revenueTarget ?? null),
      content: contentAjustada ? ajuste!.contentTarget : (padrao?.contentTarget ?? null),
    },
    ajustada: { revenue: revenueAjustada, content: contentAjustada },
  };
}

/**
 * Quanto do mês já passou, de 0 a 1, no fuso de Brasília. Mês encerrado = 1;
 * mês futuro = 0. É a régua do "ritmo": no dia 15 de um mês de 30 dias, quem
 * fez metade da meta está no ritmo.
 */
export function monthElapsedFraction(monthKey: string, agora: Date = new Date()): number {
  const { start, end } = getMonthRangeBrazil(monthKey);
  if (agora.getTime() >= end.getTime()) return 1;
  if (agora.getTime() <= start.getTime()) return 0;
  return (agora.getTime() - start.getTime()) / (end.getTime() - start.getTime());
}

export type GoalStatus = "SEM_META" | "BATIDA" | "NO_RITMO" | "ABAIXO_DO_RITMO" | "NAO_BATIDA";

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  SEM_META: "Sem meta",
  BATIDA: "Meta batida",
  NO_RITMO: "No ritmo",
  ABAIXO_DO_RITMO: "Abaixo do ritmo",
  NAO_BATIDA: "Não batida",
};

export interface GoalProgress {
  target: number | null;
  actual: number;
  /** actual / target (pode passar de 1); nulo sem meta. */
  ratio: number | null;
  status: GoalStatus;
}

/**
 * Progresso de uma medida contra a meta. `fracaoDoMes` vem de
 * `monthElapsedFraction`: com o mês encerrado (1), quem não chegou à meta
 * fica "não batida"; com o mês em andamento, compara com a parte proporcional
 * da meta até agora.
 */
export function goalProgress(actual: number, target: number | null, fracaoDoMes: number): GoalProgress {
  if (target === null || target <= 0) return { target: null, actual, ratio: null, status: "SEM_META" };
  const ratio = actual / target;
  let status: GoalStatus;
  if (actual >= target) status = "BATIDA";
  else if (fracaoDoMes >= 1) status = "NAO_BATIDA";
  // Tolerância de centavos: soma de valores em float não pode tirar alguém do ritmo.
  else status = actual + 1e-9 >= target * fracaoDoMes ? "NO_RITMO" : "ABAIXO_DO_RITMO";
  return { target, actual, ratio, status };
}

/** Converte o Decimal do Prisma (ou nulo) em número. */
export function decimalOuNulo(valor: { toString(): string } | null | undefined): number | null {
  return valor == null ? null : Number(valor.toString());
}

/** "2026-10" → "outubro de 2026". */
export function formatMonthKeyPt(monthKey: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", month: "long", year: "numeric" }).format(
    new Date(`${monthKey}-15T12:00:00-03:00`),
  );
}

/** Texto curto de uma meta para o histórico de ações, ex.: "Vendas R$ 1.500,00 · 4 conteúdos · a partir de outubro de 2026". */
export function describeTargets(targets: GoalTargets, monthKey: string, vazio = "sem meta"): string {
  const vendas =
    targets.revenue === null
      ? `Vendas: ${vazio}`
      : `Vendas ${formatBRL(targets.revenue)}`;
  const conteudos =
    targets.content === null
      ? `Conteúdos: ${vazio}`
      : `${targets.content} conteúdo${targets.content === 1 ? "" : "s"}`;
  return `${vendas} · ${conteudos} · a partir de ${formatMonthKeyPt(monthKey)}`;
}
