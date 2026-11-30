import type { CheckoutProvider } from "@/lib/checkout/types";

/**
 * Checkout de demonstração (AR-04): não há loja ligada. Não existe cupom para
 * buscar (o admin digita o cupom à mão — ver demo/demoMode.ts) e as listas
 * vêm vazias, então sincronizações e backfill viram no-op sem `if` em cada
 * rota.
 */
export const demoCheckout: CheckoutProvider = {
  kind: "demo",

  async getCoupon(id: string) {
    throw new Error(`Modo demonstração: não há checkout para buscar o cupom ${id}`);
  },

  async listCoupons() {
    return [];
  },

  async listOrders() {
    return [];
  },
};
