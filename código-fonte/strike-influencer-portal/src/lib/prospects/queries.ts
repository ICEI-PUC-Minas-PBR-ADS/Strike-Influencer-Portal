import "server-only";
import { prisma } from "@/lib/prisma";
import { getCurrentMonthRangeBrazil } from "@/lib/dates/dateRanges";
import { sumOrdersByCoupon } from "@/lib/orders/aggregates";
import { resolvePage } from "@/lib/shared/pagination";
import type { ContentNetworkValue } from "@/lib/content/labels";
import {
  diasDesde,
  estimatedInteractions,
  funnelSummary,
  isFollowUpDue,
  isOpenStage,
  PROSPECT_STAGES,
  PROSPECT_TIERS,
  type ProspectStageValue,
  type ProspectTier,
  tierFor,
  withPotential,
} from "@/lib/prospects/prospects";

export const PROSPECT_SORTS = ["potential", "followers", "engagement", "nextContact", "updated"] as const;
export type ProspectSort = (typeof PROSPECT_SORTS)[number];

export const PROSPECT_SORT_LABELS: Record<ProspectSort, string> = {
  potential: "Potencial",
  followers: "Seguidores",
  engagement: "Engajamento",
  nextContact: "Próximo contato",
  updated: "Atualizados recentemente",
};

export interface ProspectFilters {
  stage?: string;
  network?: string;
  tier?: string;
  ownerId?: string;
  q?: string;
  followUp?: boolean;
  sort?: string;
  page?: string;
}

/** Quem pode ser responsável por um candidato: administradores ativos que editam (gestor ou dono). */
export async function getProspectOwners() {
  return prisma.adminUser.findMany({
    where: { active: true, role: { in: ["MANAGER", "OWNER"] } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

function compararNulosPorUltimo(a: number | null, b: number | null, desc: boolean): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return desc ? b - a : a - b;
}

/**
 * Lista e análise da prospecção. O volume é de centenas de candidatos, então a
 * lista inteira vem do banco de uma vez: o potencial compara cada candidato em
 * aberto com os outros em aberto (não só com a página), e filtros, ordenação e
 * paginação são feitos em memória sobre esse conjunto.
 */
export async function getProspectsPageData(filtros: ProspectFilters) {
  const [todos, owners] = await Promise.all([
    prisma.prospect.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        owner: { select: { id: true, name: true } },
        influencer: {
          select: { id: true, name: true, status: true, createdAt: true, coupon: { select: { id: true } } },
        },
      },
    }),
    getProspectOwners(),
  ]);

  const agora = new Date();
  const linhas = todos.map((p) => {
    const followers = p.followers;
    const engagementRate = p.engagementRate === null ? null : Number(p.engagementRate);
    return {
      ...p,
      stage: p.stage as ProspectStageValue,
      network: p.network as ContentNetworkValue,
      engagementRate,
      tier: tierFor(followers),
      interactions: estimatedInteractions(followers, engagementRate),
      followUpDue: isFollowUpDue({ stage: p.stage as ProspectStageValue, nextContactAt: p.nextContactAt }, agora),
      diasNaEtapa: diasDesde(p.stageChangedAt, agora),
    };
  });

  // Potencial só entre os candidatos em aberto: quem já fechou ou foi descartado não disputa prioridade.
  const abertos = withPotential(linhas.filter((l) => isOpenStage(l.stage)));
  const potencialPorId = new Map(abertos.map((l) => [l.id, l.potential]));
  const comPotencial = linhas.map((l) => ({ ...l, potential: potencialPorId.get(l.id) ?? null }));

  // Quem se inscreveu pelo site (/inscricao) e ainda espera a análise da equipe:
  // o influenciador ligado ao candidato continua PENDING. Mais recentes primeiro.
  const inscricoes = comPotencial
    .filter((l) => l.influencer?.status === "PENDING")
    .sort((a, b) => (b.influencer?.createdAt.getTime() ?? 0) - (a.influencer?.createdAt.getTime() ?? 0));

  // Resumo do funil e análise por porte (sobre todos, sem os filtros da lista).
  const contagens: Partial<Record<ProspectStageValue, number>> = {};
  for (const l of linhas) contagens[l.stage] = (contagens[l.stage] ?? 0) + 1;
  const funil = funnelSummary(contagens);

  const porPorte = PROSPECT_TIERS.map((tier) => {
    const doPorte = linhas.filter((l) => isOpenStage(l.stage) && l.tier === tier);
    const engajamentos = doPorte.flatMap((l) => (l.engagementRate === null ? [] : [l.engagementRate]));
    const interacoes = doPorte.flatMap((l) => (l.interactions === null ? [] : [l.interactions]));
    const media = (v: number[]) => (v.length > 0 ? v.reduce((s, x) => s + x, 0) / v.length : null);
    return { tier, abertos: doPorte.length, engajamentoMedio: media(engajamentos), interacoesMedias: media(interacoes) };
  });

  const fechados = linhas.filter((l) => l.stage === "CLOSED");
  const diasAteFechar = fechados.map((l) => diasDesde(l.createdAt, l.stageChangedAt));
  const mediaDiasAteFechar =
    diasAteFechar.length > 0 ? diasAteFechar.reduce((s, d) => s + d, 0) / diasAteFechar.length : null;

  // Vendas no mês atual dos influenciadores que vieram da prospecção.
  const cuponsConvertidos = fechados.flatMap((l) => (l.influencer?.coupon ? [l.influencer.coupon.id] : []));
  const { start, end } = getCurrentMonthRangeBrazil();
  const vendasConvertidos = [...(await sumOrdersByCoupon(cuponsConvertidos, start, end)).values()].reduce(
    (s, t) => s + t.revenue,
    0,
  );

  // Filtros da lista
  const q = filtros.q?.trim().toLowerCase();
  const stage = (PROSPECT_STAGES as readonly string[]).includes(filtros.stage ?? "")
    ? (filtros.stage as ProspectStageValue)
    : undefined;
  const tier = (PROSPECT_TIERS as readonly string[]).includes(filtros.tier ?? "")
    ? (filtros.tier as ProspectTier)
    : undefined;
  const network = ["INSTAGRAM", "TIKTOK", "OTHER"].includes(filtros.network ?? "")
    ? (filtros.network as ContentNetworkValue)
    : undefined;
  const ownerId = filtros.ownerId || undefined;

  const filtradas = comPotencial.filter(
    (l) =>
      (!stage || l.stage === stage) &&
      (!tier || l.tier === tier) &&
      (!network || l.network === network) &&
      (!ownerId || (ownerId === "none" ? l.ownerId === null : l.ownerId === ownerId)) &&
      (!filtros.followUp || l.followUpDue) &&
      (!q ||
        l.name.toLowerCase().includes(q) ||
        l.handle.includes(q.replace(/^@/, "")) ||
        (l.niche ?? "").toLowerCase().includes(q) ||
        (l.city ?? "").toLowerCase().includes(q)),
  );

  const sort: ProspectSort = (PROSPECT_SORTS as readonly string[]).includes(filtros.sort ?? "")
    ? (filtros.sort as ProspectSort)
    : "potential";
  const ordenadas = [...filtradas].sort((a, b) => {
    switch (sort) {
      case "followers":
        return compararNulosPorUltimo(a.followers, b.followers, true);
      case "engagement":
        return compararNulosPorUltimo(a.engagementRate, b.engagementRate, true);
      case "nextContact":
        return compararNulosPorUltimo(a.nextContactAt?.getTime() ?? null, b.nextContactAt?.getTime() ?? null, false);
      case "updated":
        return b.updatedAt.getTime() - a.updatedAt.getTime();
      default:
        return compararNulosPorUltimo(a.potential, b.potential, true);
    }
  });

  const pagina = resolvePage(filtros.page, ordenadas.length);
  const prospects = ordenadas.slice(pagina.skip, pagina.skip + pagina.take);

  return {
    prospects,
    inscricoes,
    pagina,
    owners,
    funil,
    porPorte,
    mediaDiasAteFechar,
    convertidos: fechados.filter((l) => l.influencer).length,
    vendasConvertidos,
    filtros: { stage, tier, network, ownerId, q: filtros.q?.trim() || undefined, followUp: !!filtros.followUp, sort },
  };
}

/** Um candidato para a tela de edição, com a lista de responsáveis. Nulo se não existe. */
export async function getProspectForEdit(id: string) {
  const [prospect, owners] = await Promise.all([
    prisma.prospect.findUnique({
      where: { id },
      include: { influencer: { select: { id: true, name: true } } },
    }),
    getProspectOwners(),
  ]);
  if (!prospect) return null;
  return { prospect, owners };
}

/** Candidato ainda sem influenciador, para preencher o cadastro de influenciador a partir dele. */
export async function getProspectForConversion(id: string) {
  return prisma.prospect.findFirst({
    where: { id: id.slice(0, 40), influencerId: null },
    select: { id: true, name: true, email: true, handle: true },
  });
}
