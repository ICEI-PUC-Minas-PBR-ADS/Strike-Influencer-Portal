import { NextRequest, NextResponse } from "next/server";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";

/** O influenciador só pode excluir conteúdo próprio e que ainda não foi conferido pela equipe. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await verifyInfluencerSession();
  const { id } = await params;

  await prisma.contentPost.deleteMany({
    where: { id, influencerId: session.influencerId, status: "PENDING_REVIEW" },
  });

  return NextResponse.redirect(new URL("/dashboard/content?ok=conteudo-excluido", request.url), 303);
}
