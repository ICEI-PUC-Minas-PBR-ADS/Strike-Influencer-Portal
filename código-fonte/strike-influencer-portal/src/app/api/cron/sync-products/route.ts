import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron/authorize";
import { shopifyConfigurada } from "@/lib/shopify/client";
import { syncProducts } from "@/lib/shopify/syncProducts";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Sem Shopify configurada não há catálogo para buscar: responde 200 com o
  // motivo (para o log do agendador) em vez de 500 por variável ausente.
  if (!shopifyConfigurada()) {
    return NextResponse.json({ ok: true, ignorado: "shopify-nao-configurada" });
  }

  const result = await syncProducts();
  return NextResponse.json({ ok: true, ...result });
}
