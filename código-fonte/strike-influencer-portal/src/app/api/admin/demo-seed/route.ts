import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { registrarAcao } from "@/lib/admin/auditLog";
import { isDemoMode } from "@/lib/demo/demoMode";
import { semearDadosDemo } from "@/lib/demo/demoSeed";

/**
 * Apaga o banco e carrega os dados fictícios de demonstração. Só existe em modo
 * demonstração e só para o admin logado.
 */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  if (!isDemoMode()) {
    return NextResponse.json({ error: "Disponível só em modo demonstração" }, { status: 409 });
  }

  const resumo = await semearDadosDemo();
  await registrarAcao(acesso.sessao, "demo.dados_carregados", null, `${resumo.pedidos} pedidos`);
  const url = new URL("/admin", request.url);
  url.searchParams.set("demo", "semeado");
  url.searchParams.set("pedidos", String(resumo.pedidos));
  return NextResponse.redirect(url, 303);
}
