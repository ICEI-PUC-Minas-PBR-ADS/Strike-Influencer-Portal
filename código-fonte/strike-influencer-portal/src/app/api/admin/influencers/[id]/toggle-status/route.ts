import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { mapErrorToResponse } from "@/lib/errors";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";
import { alternarStatusInfluenciador } from "@/lib/influencers/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const formData = await request.formData().catch(() => null);
  const returnTo = resolveReturnTo(formData?.get("returnTo") ?? null, "/admin", "/admin");

  try {
    const aviso = await alternarStatusInfluenciador({ id, sessao: acesso.sessao });
    return NextResponse.redirect(
      new URL(aviso ? comAviso(returnTo, aviso) : returnTo, request.url),
      303,
    );
  } catch (erro) {
    return mapErrorToResponse(erro, request);
  }
}
