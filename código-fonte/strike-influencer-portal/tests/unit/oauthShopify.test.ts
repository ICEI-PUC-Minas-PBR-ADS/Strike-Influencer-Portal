import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { oauthShopifyHabilitado } from "@/lib/shopify/oauthHabilitado";

describe("oauthShopifyHabilitado", () => {
  it("desligado em produção por padrão", () => {
    expect(oauthShopifyHabilitado({ NODE_ENV: "production" })).toBe(false);
  });

  it("ligado em produção só com ENABLE_SHOPIFY_OAUTH=true", () => {
    expect(oauthShopifyHabilitado({ NODE_ENV: "production", ENABLE_SHOPIFY_OAUTH: "true" })).toBe(true);
    expect(oauthShopifyHabilitado({ NODE_ENV: "production", ENABLE_SHOPIFY_OAUTH: " TRUE " })).toBe(true);
  });

  it.each(["false", "1", "yes", ""])("valor diferente de true não liga: %s", (valor) => {
    expect(oauthShopifyHabilitado({ NODE_ENV: "production", ENABLE_SHOPIFY_OAUTH: valor })).toBe(false);
  });

  it("ligado em desenvolvimento (npm run dev), como o README descreve", () => {
    expect(oauthShopifyHabilitado({ NODE_ENV: "development" })).toBe(true);
  });

  it("desligado em teste e sem NODE_ENV", () => {
    expect(oauthShopifyHabilitado({ NODE_ENV: "test" })).toBe(false);
    expect(oauthShopifyHabilitado({})).toBe(false);
  });

  it.each(["start", "callback"])("a rota %s confere a chave antes de tudo", (rota) => {
    const fonte = readFileSync(join(process.cwd(), "src", "app", "api", "shopify", "oauth", rota, "route.ts"), "utf-8");
    const corpo = fonte.slice(fonte.indexOf("export async function GET"));
    expect(corpo.indexOf("oauthShopifyHabilitado()")).toBeGreaterThan(0);
    expect(corpo.indexOf("oauthShopifyHabilitado()")).toBeLessThan(corpo.indexOf("process.env.SHOPIFY"));
  });
});
