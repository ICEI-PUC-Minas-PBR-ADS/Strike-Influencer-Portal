import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { backfillOrders } from "@/lib/checkout/backfillOrders";

export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  // Em modo demonstração o checkout devolve lista vazia e nada acontece (AR-04).
  await backfillOrders();
  return redirecionar("/admin");
}
