import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";

/** Alterna o conteúdo entre "aguardando conferência" e "conferido". */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const formData = await request.formData();
  const returnTo = resolveReturnTo(formData.get("returnTo"), "/admin/", "/admin/content");

  const post = await prisma.contentPost.findUnique({ where: { id }, select: { status: true } });
  let aviso = "";
  if (post) {
    const reviewed = post.status !== "REVIEWED";
    aviso = reviewed ? "conteudo-conferido" : "conferencia-desfeita";
    await prisma.contentPost.update({
      where: { id },
      data: { status: reviewed ? "REVIEWED" : "PENDING_REVIEW", reviewedAt: reviewed ? new Date() : null },
    });
  }

  return NextResponse.redirect(new URL(aviso ? comAviso(returnTo, aviso) : returnTo, request.url), 303);
}
