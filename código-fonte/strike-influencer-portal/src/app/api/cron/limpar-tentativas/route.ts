import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron/authorize";
import { limparTentativasVencidas } from "@/lib/auth/rateLimit";

/**
 * Limpeza diária da tabela RateLimitBucket (ver vercel.json). Protegida pelo
 * CRON_SECRET como as demais rotas de cron. Roda também no modo
 * demonstração, porque o limite de tentativas funciona nos dois modos.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apagados = await limparTentativasVencidas();
  return NextResponse.json({ ok: true, apagados });
}
