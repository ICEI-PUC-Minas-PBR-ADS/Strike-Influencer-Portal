import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { backfillOrders } from "@/lib/checkout/backfillOrders";

export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  // Em modo demonstração o checkout devolve lista vazia e nada acontece (AR-04).
  await backfillOrders();
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
