import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const formData = await request.formData();
  const returnTo = resolveReturnTo(formData.get("returnTo"), "/admin/", "/admin/content");

  await prisma.contentPost.deleteMany({ where: { id } });

  return NextResponse.redirect(new URL(comAviso(returnTo, "conteudo-excluido"), request.url), 303);
}
