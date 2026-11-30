import { describe, expect, it } from "vitest";
import { mapShopifyProduct } from "@/lib/shopify/mapProduct";

const no = {
  id: "gid://shopify/Product/123",
  handle: "camiseta-classic",
  title: "Camiseta Classic",
  featuredImage: { url: "https://cdn.exemplo/cam.jpg" },
  onlineStoreUrl: "https://loja.exemplo/products/camiseta-classic",
  variants: { nodes: [{ inventoryItem: { unitCost: { amount: "42.50" } } }] },
};

describe("mapShopifyProduct (AR-04)", () => {
  it("mapeia o nó do GraphQL para o formato da tabela, com custo numérico", () => {
    expect(mapShopifyProduct(no)).toEqual({
      shopifyGid: "gid://shopify/Product/123",
      handle: "camiseta-classic",
      title: "Camiseta Classic",
      imageUrl: "https://cdn.exemplo/cam.jpg",
      onlineStoreUrl: "https://loja.exemplo/products/camiseta-classic",
      costPerItem: 42.5,
    });
  });
  it("produto fora da loja on-line é descartado (null)", () => {
    expect(mapShopifyProduct({ ...no, onlineStoreUrl: null })).toBeNull();
  });
  it("sem imagem e sem custo (escopo read_inventory ausente) vira null nos dois campos", () => {
    const produto = mapShopifyProduct({ ...no, featuredImage: null, variants: { nodes: [] } });
    expect(produto?.imageUrl).toBeNull();
    expect(produto?.costPerItem).toBeNull();
  });
});
