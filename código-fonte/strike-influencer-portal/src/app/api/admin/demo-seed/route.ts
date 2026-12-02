import { NextRequest, NextResponse } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { registrarAcao } from "@/lib/admin/auditLog";
import { isDemoMode, semeaduraDemoPermitida } from "@/lib/demo/demoMode";
import { semearDadosDemo } from "@/lib/demo/demoSeed";

/**
 * Apaga o banco e carrega os dados fictícios de demonstração. Só existe em modo
 * demonstração, só para o admin logado e nunca com BLOQUEAR_SEMEADURA_DEMO=true
 * (produção).
 */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  if (!isDemoMode()) {
    return NextResponse.json({ error: "Disponível só em modo demonstração" }, { status: 409 });
  }
  if (!semeaduraDemoPermitida()) {
    return NextResponse.json({ error: "Bloqueado neste ambiente (BLOQUEAR_SEMEADURA_DEMO)" }, { status: 403 });
  }

  const resumo = await semearDadosDemo();
  await registrarAcao(acesso.sessao, "demo.dados_carregados", null, `${resumo.pedidos} pedidos`);
  const busca = new URLSearchParams({ demo: "semeado", pedidos: String(resumo.pedidos) });
  return redirecionar(`/admin?${busca}`);
}
