import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";
import { registrarAcao } from "@/lib/admin/auditLog";
import { describeContentPost } from "@/lib/content/describe";

/**
 * Alterna o conteúdo entre "aguardando conferência" e "conferido". Só conteúdo
 * conferido conta na pontuação das Análises; cada mudança vai para o histórico
 * de ações com o nome de quem conferiu.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const formData = await request.formData();
  const returnTo = resolveReturnTo(formData.get("returnTo"), "/admin/", "/admin/content");

  const post = await prisma.contentPost.findUnique({
    where: { id },
    select: { status: true, type: true, network: true, publishedAt: true, influencer: { select: { name: true } } },
  });
  let aviso = "";
  if (post) {
    const reviewed = post.status !== "REVIEWED";
    aviso = reviewed ? "conteudo-conferido" : "conferencia-desfeita";
    await prisma.contentPost.update({
      where: { id },
      data: { status: reviewed ? "REVIEWED" : "PENDING_REVIEW", reviewedAt: reviewed ? new Date() : null },
    });
    await registrarAcao(
      acesso.sessao,
      reviewed ? "conteudo.conferido" : "conteudo.conferencia_desfeita",
      post.influencer.name,
      describeContentPost(post),
    );
  }

  return redirecionar(aviso ? comAviso(returnTo, aviso) : returnTo);
}
