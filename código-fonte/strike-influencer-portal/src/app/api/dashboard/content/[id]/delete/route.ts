import { NextRequest, NextResponse } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { prisma } from "@/lib/prisma";

/** O influenciador só pode excluir conteúdo próprio e que ainda não foi conferido pela equipe. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await verifyInfluencerSession();
  // Registro pelo influenciador oculto por enquanto (lib/content/feature.ts).
  if (!conteudoDoInfluenciadorAtivo()) return new NextResponse("Not found", { status: 404 });
  const { id } = await params;

  await prisma.contentPost.deleteMany({
    where: { id, influencerId: session.influencerId, status: "PENDING_REVIEW" },
  });

  return redirecionar("/dashboard/content?ok=conteudo-excluido");
}
