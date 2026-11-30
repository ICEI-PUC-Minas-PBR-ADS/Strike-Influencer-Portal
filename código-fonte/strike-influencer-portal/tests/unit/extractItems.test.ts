import { describe, expect, it } from "vitest";
import { extractYampiItems } from "@/lib/yampi/extractItems";

describe("extractYampiItems (FT-01a)", () => {
  it("lê a forma items.data[] (padrão dos recursos v2 da Yampi)", () => {
    const itens = extractYampiItems({
      items: {
        data: [
          { id: 901, sku: "CAM-P", title: "Camiseta Classic P", quantity: 2, price: 89.9 },
          { id: 902, sku: "BON-U", title: "Boné Logo", quantity: 1, price: 59.9 },
        ],
      },
    });
    expect(itens).toEqual([
      { itemKey: "901", productRef: "CAM-P", title: "Camiseta Classic P", quantity: 2, unitValue: 89.9 },
      { itemKey: "902", productRef: "BON-U", title: "Boné Logo", quantity: 1, unitValue: 59.9 },
    ]);
  });

  it("lê items[] direto e nomes alternativos de campo", () => {
    const itens = extractYampiItems({
      items: [{ sku: "CAM-M", product_title: "Camiseta M", qty: "3", value: "79.90" }],
    });
    expect(itens).toEqual([
      { itemKey: "CAM-M", productRef: "CAM-M", title: "Camiseta M", quantity: 3, unitValue: 79.9 },
    ]);
  });

  it("item sem id nem sku ganha chave pela posição (idempotência preservada)", () => {
    const itens = extractYampiItems({ items: [{ title: "Avulso", quantity: 1, price: 10 }] });
    expect(itens[0].itemKey).toBe("pos-0");
    expect(itens[0].productRef).toBeNull();
  });

  it("quantidade estranha vira pelo menos 1; valores ausentes viram 0", () => {
    const itens = extractYampiItems({ items: [{ id: 1, title: "X", quantity: 0.4 }] });
    expect(itens[0].quantity).toBe(1);
    expect(itens[0].unitValue).toBe(0);
  });

  it.each([
    ["sem items", {}],
    ["items nulo", { items: null }],
    ["items string", { items: "nada" }],
    ["resource não-objeto", "texto"],
    ["data não-array", { items: { data: { oops: 1 } } }],
  ])("forma inesperada devolve lista vazia: %s", (_nome, resource) => {
    expect(extractYampiItems(resource)).toEqual([]);
  });

  it("item não-objeto dentro da lista é ignorado sem lançar", () => {
    const itens = extractYampiItems({ items: [null, "x", { id: 7, title: "Ok", quantity: 1, price: 5 }] });
    expect(itens).toHaveLength(1);
    expect(itens[0].itemKey).toBe("7");
  });
});
