import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron/authorize";
import { backfillOrders } from "@/lib/checkout/backfillOrders";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Em modo demonstração o checkout devolve lista vazia e nada muda (AR-04);
  // a resposta traz `provider: "demo"` para quem olhar o log saber.
  const result = await backfillOrders();
  return NextResponse.json({ ok: true, ...result });
}
