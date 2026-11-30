import { describe, expect, it } from "vitest";
import { mapYampiCoupon, mapYampiOrder } from "@/lib/yampi/mapOrder";

/**
 * Fixtures na forma confirmada contra pedidos reais da Yampi (ver nota em
 * mapOrder.ts): o `resource` do webhook e o objeto da listagem são iguais.
 */
const pedidoDoWebhook = {
  id: 48213,
  status: { data: { id: 3, name: "Pago", alias: "paid" } },
  value_total: 189.8,
  value_discount: 18.98,
  value_products: 179.8,
  value_shipping: 28.98,
  promocode_id: 7731,
  created_at: { date: "2026-09-10 14:22:07.000000", timezone_type: 3, timezone: "America/Sao_Paulo" },
  customer: { data: { id: 1 } },
  items: {
    data: [
      { id: 901, sku: "CAM-P", title: "Camiseta Classic P", quantity: 2, price: 89.9 },
    ],
  },
};

describe("mapYampiOrder (AR-04)", () => {
  it("normaliza o pedido do webhook: ids como texto, status pelo alias, data em Brasília, itens extraídos", () => {
    const pedido = mapYampiOrder(pedidoDoWebhook);
    expect(pedido.externalId).toBe("48213");
    expect(pedido.status).toBe("paid");
    expect(pedido.valueTotal).toBe(189.8);
    expect(pedido.valueDiscount).toBe(18.98);
    expect(pedido.valueProducts).toBe(179.8);
    expect(pedido.couponId).toBe("7731");
    expect(pedido.orderedAt.toISOString()).toBe("2026-09-10T17:22:07.000Z");
    expect(pedido.items).toEqual([
      { itemKey: "901", productRef: "CAM-P", title: "Camiseta Classic P", quantity: 2, unitValue: 89.9 },
    ]);
    expect(pedido.rawItems).toBe(pedidoDoWebhook.items);
  });

  it("status pode vir como texto simples; sem alias vira 'unknown'", () => {
    expect(mapYampiOrder({ ...pedidoDoWebhook, status: "cancelled" }).status).toBe("cancelled");
    expect(mapYampiOrder({ ...pedidoDoWebhook, status: { data: {} } }).status).toBe("unknown");
  });

  it("pedido sem cupom, sem desconto e sem itens não quebra", () => {
    const pedido = mapYampiOrder({
      id: 1,
      status: "paid",
      value_total: 10,
      value_discount: null,
      value_products: 10,
      promocode_id: null,
      created_at: { date: "2026-01-01 00:00:00.000000" },
    });
    expect(pedido.couponId).toBeNull();
    expect(pedido.valueDiscount).toBe(0);
    expect(pedido.items).toEqual([]);
    expect(pedido.rawItems).toEqual({});
  });
});

describe("mapYampiCoupon (AR-04)", () => {
  it("promocode da Yampi vira cupom interno com id em texto", () => {
    expect(
      mapYampiCoupon({ id: 7731, code: "ANA10", discount_type: "percentage", value: "10.00", active: true }),
    ).toEqual({ id: "7731", code: "ANA10", discountType: "percentage", discountValue: "10.00", active: true });
  });
});
