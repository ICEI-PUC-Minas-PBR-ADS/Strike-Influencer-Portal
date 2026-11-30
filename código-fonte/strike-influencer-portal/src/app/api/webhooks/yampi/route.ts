import { NextRequest, NextResponse } from "next/server";
import { verifyYampiWebhookSignature } from "@/lib/yampi/verifyWebhook";
import { mapYampiOrder, type YampiOrderData } from "@/lib/yampi/mapOrder";
import { YampiWebhookSchema } from "@/lib/yampi/webhookSchema";
import { persistOrder } from "@/lib/orders/persistOrder";

const ORDER_EVENTS = new Set(["order.created", "order.paid", "order.status.updated"]);

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-yampi-hmac-sha256");
  const webhookSecret = process.env.YAMPI_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("YAMPI_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  if (!verifyYampiWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    console.error("Webhook da Yampi com corpo que não é JSON:", rawBody.slice(0, 2000));
    return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
  }

  const parsed = YampiWebhookSchema.safeParse(json);
  if (!parsed.success) {
    // 400 faz a Yampi reentregar algumas vezes; o corpo fica no log para
    // reprocessar à mão se for um formato novo legítimo.
    console.error("Webhook da Yampi rejeitado pelo schema:", parsed.error.message, rawBody.slice(0, 2000));
    return NextResponse.json({ error: "Payload inesperado" }, { status: 400 });
  }

  if (!ORDER_EVENTS.has(parsed.data.event)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  // Mapper puro + persistência separada (AR-04).
  await persistOrder(mapYampiOrder(parsed.data.resource as YampiOrderData));

  return NextResponse.json({ ok: true });
}
