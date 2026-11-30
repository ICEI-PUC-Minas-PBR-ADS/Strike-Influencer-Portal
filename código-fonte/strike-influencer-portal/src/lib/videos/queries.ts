import "server-only";
import { prisma } from "@/lib/prisma";

/** Vídeos tutoriais na ordem de exibição, para o admin e para o painel do influenciador. */
export async function getTutorialVideos() {
  return prisma.tutorialVideo.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}
