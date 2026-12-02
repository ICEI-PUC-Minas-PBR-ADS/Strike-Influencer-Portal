import { afterAll, describe, expect, it } from "vitest";
import { shopifyConfigurada } from "@/lib/shopify/client";

const original = {
  dominio: process.env.SHOPIFY_STORE_DOMAIN,
  token: process.env.SHOPIFY_ADMIN_ACCESS_TOKEN,
};

function definir(dominio?: string, token?: string) {
  if (dominio === undefined) delete process.env.SHOPIFY_STORE_DOMAIN;
  else process.env.SHOPIFY_STORE_DOMAIN = dominio;
  if (token === undefined) delete process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  else process.env.SHOPIFY_ADMIN_ACCESS_TOKEN = token;
}

describe("shopifyConfigurada", () => {
  afterAll(() => definir(original.dominio, original.token));

  it("exige loja e token", () => {
    definir("strike.myshopify.com", "shpat_x");
    expect(shopifyConfigurada()).toBe(true);
  });

  it("sem um dos dois, a sincronização é pulada", () => {
    definir(undefined, undefined);
    expect(shopifyConfigurada()).toBe(false);
    definir("strike.myshopify.com", undefined);
    expect(shopifyConfigurada()).toBe(false);
    definir(undefined, "shpat_x");
    expect(shopifyConfigurada()).toBe(false);
    definir("", "");
    expect(shopifyConfigurada()).toBe(false);
  });
});
