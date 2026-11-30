import type { CheckoutCoupon, CheckoutOrder, CheckoutProvider } from "@/lib/checkout/types";
import { getPromocodeById, listAllOrders, listAllPromocodes } from "@/lib/yampi/client";
import { mapYampiCoupon, mapYampiOrder } from "@/lib/yampi/mapOrder";

/**
 * Implementação real da interface de checkout (AR-04): chama a API da Yampi e
 * devolve tudo já no formato interno (mappers puros em yampi/mapOrder.ts).
 * A API não filtra pedidos por data no servidor, então o `since` é aplicado aqui.
 */
export const yampiCheckout: CheckoutProvider = {
  kind: "yampi",

  async getCoupon(id: string): Promise<CheckoutCoupon> {
    return mapYampiCoupon(await getPromocodeById(id));
  },

  async listCoupons(): Promise<CheckoutCoupon[]> {
    return (await listAllPromocodes()).map(mapYampiCoupon);
  },

  async listOrders(since?: Date): Promise<CheckoutOrder[]> {
    const orders = (await listAllOrders()).map(mapYampiOrder);
    return since ? orders.filter((order) => order.orderedAt >= since) : orders;
  },
};
