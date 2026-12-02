import "server-only";
import { prisma } from "@/lib/prisma";
import { getMonthRangeBrazil } from "@/lib/dates/dateRanges";
import { sumOrdersByCoupon } from "@/lib/orders/aggregates";
import { getReviewedContentForPeriod } from "@/lib/analytics/analytics";
import {
  decimalOuNulo,
  type GoalProgress,
  type GoalRecord,
  type GoalTargets,
  goalProgress,
  monthElapsedFraction,
  resolveTargets,
  vigenteEm,
} from "@/lib/goals/goals";

export interface InfluencerGoalRow {
  influencerId: string;
  name: string;
  couponCode: string | null;
  revenue: GoalProgress;
  content: GoalProgress;
  ajustada: { revenue: boolean; content: boolean };
}

function paraRegistro(linha: {
  month: string;
  revenueTarget: { toString(): string } | null;
  contentTarget: number | null;
}): GoalRecord {
  return { month: linha.month, revenueTarget: decimalOuNulo(linha.revenueTarget), contentTarget: linha.contentTarget };
}

/** Linhas de meta padrão até `month` (a vigente é a de maior mês). */
async function padroesAte(month: string): Promise<GoalRecord[]> {
  const linhas = await prisma.goalDefault.findMany({ where: { month: { lte: month } } });
  return linhas.map(paraRegistro);
}

/**
 * Metas e progresso do mês para os influenciadores ATIVOS (ou só um, no painel
 * dele). Vendas e conteúdos vêm agregados do banco, como nas Análises.
 */
export async function getGoalRowsForMonth(
  month: string,
  options: { influencerId?: string } = {},
): Promise<{ padrao: GoalTargets; rows: InfluencerGoalRow[] }> {
  const { start, end } = getMonthRangeBrazil(month);
  const influencers = await prisma.influencer.findMany({
    where: options.influencerId ? { id: options.influencerId } : { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, coupon: { select: { id: true, code: true } } },
  });
  const ids = influencers.map((influencer) => influencer.id);

  const [padroes, ajustes, ordersByCoupon, contentByInfluencer] = await Promise.all([
    padroesAte(month),
    prisma.influencerGoal.findMany({ where: { influencerId: { in: ids }, month: { lte: month } } }),
    sumOrdersByCoupon(
      influencers.flatMap((influencer) => (influencer.coupon ? [influencer.coupon.id] : [])),
      start,
      end,
    ),
    getReviewedContentForPeriod(start, end),
  ]);

  const ajustesPorInfluencer = new Map<string, GoalRecord[]>();
  for (const ajuste of ajustes) {
    const lista = ajustesPorInfluencer.get(ajuste.influencerId) ?? [];
    lista.push(paraRegistro(ajuste));
    ajustesPorInfluencer.set(ajuste.influencerId, lista);
  }

  const fracao = monthElapsedFraction(month);
  const rows = influencers.map((influencer) => {
    const { targets, ajustada } = resolveTargets(padroes, ajustesPorInfluencer.get(influencer.id) ?? [], month);
    const revenue = (influencer.coupon && ordersByCoupon.get(influencer.coupon.id)?.revenue) || 0;
    const content = contentByInfluencer.get(influencer.id)?.count ?? 0;
    return {
      influencerId: influencer.id,
      name: influencer.name,
      couponCode: influencer.coupon?.code ?? null,
      revenue: goalProgress(revenue, targets.revenue, fracao),
      content: goalProgress(content, targets.content, fracao),
      ajustada,
    };
  });

  const padrao = vigenteEm(padroes, month);
  return {
    padrao: { revenue: padrao?.revenueTarget ?? null, content: padrao?.contentTarget ?? null },
    rows,
  };
}

/** Meta e progresso de um influenciador no mês (card do painel dele). */
export async function getInfluencerGoalForMonth(influencerId: string, month: string): Promise<InfluencerGoalRow | null> {
  const { rows } = await getGoalRowsForMonth(month, { influencerId });
  return rows[0] ?? null;
}

/**
 * Tela de ajuste da meta de um influenciador: o ajuste vigente no mês atual
 * (para preencher o formulário) e a meta padrão vigente (para o texto de ajuda).
 */
export async function getGoalAdjustData(influencerId: string, month: string) {
  const [influencer, padroes, ajustes] = await Promise.all([
    prisma.influencer.findUnique({ where: { id: influencerId }, select: { id: true, name: true, status: true } }),
    padroesAte(month),
    prisma.influencerGoal.findMany({ where: { influencerId, month: { lte: month } } }),
  ]);
  if (!influencer) return null;
  const padrao = vigenteEm(padroes, month);
  const ajuste = vigenteEm(ajustes.map(paraRegistro), month);
  return {
    influencer,
    padrao: { revenue: padrao?.revenueTarget ?? null, content: padrao?.contentTarget ?? null } as GoalTargets,
    ajuste: { revenue: ajuste?.revenueTarget ?? null, content: ajuste?.contentTarget ?? null } as GoalTargets,
  };
}
