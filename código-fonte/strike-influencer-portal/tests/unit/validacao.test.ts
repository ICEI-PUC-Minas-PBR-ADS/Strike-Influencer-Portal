import { describe, expect, it } from "vitest";
import { parseDateParamBrazil } from "@/lib/dates/dateRanges";
import { YampiWebhookSchema } from "@/lib/yampi/webhookSchema";

describe("parseDateParamBrazil (TD-01)", () => {
  it("aceita data real e devolve o dia certo no Brasil", () => {
    const d = parseDateParamBrazil("2026-09-28");
    expect(d).not.toBeNull();
    expect(d!.toISOString()).toBe("2026-09-28T15:00:00.000Z");
  });
  it.each(["9999-99-99", "2026-02-30", "lixo", "2026-9-8", "", "2026-09-28T00:00", "0000-00-00"])(
    "rejeita %j sem lançar",
    (bruto) => {
      expect(parseDateParamBrazil(bruto)).toBeNull();
    },
  );
  it("ausente devolve null", () => {
    expect(parseDateParamBrazil(undefined)).toBeNull();
    expect(parseDateParamBrazil(null)).toBeNull();
  });
});

/** Payload no formato confirmado contra pedidos reais (ver upsertOrder.ts). */
function pedidoValido() {
  return {
    event: "order.paid",
    resource: {
      id: 12345,
      status: { data: { alias: "paid" } },
      value_total: 199.9,
      value_discount: 10,
      value_products: 179.9,
      promocode_id: 777,
      created_at: { date: "2026-09-28 14:03:00.000000", timezone: "UTC" },
    },
  };
}

describe("YampiWebhookSchema (AR-01)", () => {
  it("aceita o payload real de order.paid", () => {
    expect(YampiWebhookSchema.safeParse(pedidoValido()).success).toBe(true);
  });
  it("aceita status como string e desconto ausente (variações vistas)", () => {
    const p = pedidoValido();
    p.resource.status = "paid" as never;
    delete (p.resource as Record<string, unknown>).value_discount;
    expect(YampiWebhookSchema.safeParse(p).success).toBe(true);
  });
  it("aceita campos extras que a Yampi acrescentar (passthrough)", () => {
    const p = pedidoValido() as Record<string, unknown>;
    (p.resource as Record<string, unknown>).novidade = { qualquer: "coisa" };
    expect(YampiWebhookSchema.safeParse(p).success).toBe(true);
  });
  it("aceita items presente (preparação para FT-01a)", () => {
    const p = pedidoValido() as { resource: Record<string, unknown> };
    p.resource.items = { data: [{ sku: "ABC", quantity: 2 }] };
    expect(YampiWebhookSchema.safeParse(p).success).toBe(true);
  });
  it.each([
    ["sem resource", { event: "order.paid" }],
    ["id como string", (() => { const p = pedidoValido(); (p.resource as Record<string, unknown>).id = "12345"; return p; })()],
    ["sem value_total", (() => { const p = pedidoValido(); delete (p.resource as Record<string, unknown>).value_total; return p; })()],
    ["corpo que não é objeto", "texto qualquer"],
  ])("rejeita payload malformado: %s", (_nome, payload) => {
    expect(YampiWebhookSchema.safeParse(payload).success).toBe(false);
  });
});
