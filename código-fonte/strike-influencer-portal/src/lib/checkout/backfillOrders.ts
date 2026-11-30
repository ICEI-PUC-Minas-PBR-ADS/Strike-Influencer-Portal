import { getCheckoutProvider } from "@/lib/checkout/provider";
import { persistOrder } from "@/lib/orders/persistOrder";

/**
 * Varre os pedidos do checkout e grava os que têm cupom. Necessário porque o
 * webhook só pega pedidos feitos DEPOIS de configurado — isto traz o histórico
 * no momento em que um cupom é mapeado (e pode rodar de novo a qualquer hora
 * como rede de segurança para webhooks perdidos). Barato no volume atual da
 * Strike (~100 pedidos, uma página da API); rever se crescer muito.
 * Em modo demonstração a lista vem vazia e nada acontece.
 */
export async function backfillOrders(): Promise<{ matched: number; scanned: number; provider: string }> {
  const checkout = getCheckoutProvider();
  const orders = await checkout.listOrders();
  let matched = 0;

  for (const order of orders) {
    if (order.couponId === null) continue;
    await persistOrder(order);
    matched += 1;
  }

  return { matched, scanned: orders.length, provider: checkout.kind };
}
