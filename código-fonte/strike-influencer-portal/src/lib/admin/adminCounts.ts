import "server-only";
import { prisma } from "@/lib/prisma";
import { fimDoDiaBrazil, OPEN_PROSPECT_STAGES } from "@/lib/prospects/prospects";

/** Contadores exibidos na navegação do admin ao lado de "Usuários", "Conteúdos" e "Prospecção". */
export interface AdminNavCounts {
  pendingInfluencers: number;
  pendingContent: number;
  /** Candidatos em aberto com o próximo contato marcado para hoje ou antes (horário de Brasília). */
  prospectFollowUpsDue: number;
}

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  const [pendingInfluencers, pendingContent, prospectFollowUpsDue] = await Promise.all([
    prisma.influencer.count({ where: { status: "PENDING" } }),
    prisma.contentPost.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.prospect.count({
      where: { stage: { in: [...OPEN_PROSPECT_STAGES] }, nextContactAt: { lt: fimDoDiaBrazil() } },
    }),
  ]);
  return { pendingInfluencers, pendingContent, prospectFollowUpsDue };
}
