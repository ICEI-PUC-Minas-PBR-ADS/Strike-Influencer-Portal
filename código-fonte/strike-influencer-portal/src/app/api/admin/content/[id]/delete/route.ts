import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";
import { registrarAcao } from "@/lib/admin/auditLog";
import { describeContentPost } from "@/lib/content/describe";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const formData = await request.formData();
  const returnTo = resolveReturnTo(formData.get("returnTo"), "/admin/", "/admin/content");

  const post = await prisma.contentPost.findUnique({
    where: { id },
    select: { type: true, network: true, publishedAt: true, influencer: { select: { name: true } } },
  });
  await prisma.contentPost.deleteMany({ where: { id } });
  if (post) {
    await registrarAcao(acesso.sessao, "conteudo.excluido", post.influencer.name, describeContentPost(post));
  }

  return redirecionar(comAviso(returnTo, "conteudo-excluido"));
}
