import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { mapErrorToResponse } from "@/lib/errors";
import { recusarInscricao } from "@/lib/influencers/service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  try {
    await recusarInscricao({ id, sessao: acesso.sessao });
  } catch (erro) {
    return mapErrorToResponse(erro, request);
  }
  return NextResponse.redirect(
    new URL("/admin/influencers/pending?ok=inscricao-recusada", request.url),
    303,
  );
}
