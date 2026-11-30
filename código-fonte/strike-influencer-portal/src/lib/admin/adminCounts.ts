import "server-only";
import { prisma } from "@/lib/prisma";

/** Contadores exibidos na navegação do admin ao lado de "Pendentes" e "Conteúdos". */
export interface AdminNavCounts {
  pendingInfluencers: number;
  pendingContent: number;
}

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  const [pendingInfluencers, pendingContent] = await Promise.all([
    prisma.influencer.count({ where: { status: "PENDING" } }),
    prisma.contentPost.count({ where: { status: "PENDING_REVIEW" } }),
  ]);
  return { pendingInfluencers, pendingContent };
}
