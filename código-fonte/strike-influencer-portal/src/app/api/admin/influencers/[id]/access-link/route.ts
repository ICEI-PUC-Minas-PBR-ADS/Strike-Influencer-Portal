import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { gerarLinkDeAcessoPeloAdmin } from "@/lib/auth/linkDeAcessoAdmin";
import { mapErrorToResponse } from "@/lib/errors";

/**
 * Gera um link de acesso de uso único para o influenciador (ver
 * linkDeAcessoAdmin.ts). Responde em JSON: a tela de edição mostra o link para
 * copiar e mandar pelo WhatsApp. Só gestor ou dono.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  try {
    const resultado = await gerarLinkDeAcessoPeloAdmin({ influencerId: id, sessao: acesso.sessao });
    if (!resultado) {
      return NextResponse.json({ error: "Influenciador não encontrado ou inativo." }, { status: 404 });
    }
    return NextResponse.json({ link: resultado.link }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    return mapErrorToResponse(erro, request);
  }
}
