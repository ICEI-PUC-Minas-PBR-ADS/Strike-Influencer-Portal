import { describe, expect, it } from "vitest";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { AdminContentPostFormSchema } from "@/lib/content/schema";

/** Roda `fn` com a variável no valor dado (undefined = ausente) e devolve o valor original no fim. */
function comVariavel(valor: string | undefined, fn: () => void) {
  const original = process.env.INFLUENCER_CONTENT_ENABLED;
  try {
    if (valor === undefined) delete process.env.INFLUENCER_CONTENT_ENABLED;
    else process.env.INFLUENCER_CONTENT_ENABLED = valor;
    fn();
  } finally {
    if (original === undefined) delete process.env.INFLUENCER_CONTENT_ENABLED;
    else process.env.INFLUENCER_CONTENT_ENABLED = original;
  }
}

describe("registro de conteúdo pelo influenciador (oculto por padrão)", () => {
  it("sem a variável, fica oculto", () => {
    comVariavel(undefined, () => expect(conteudoDoInfluenciadorAtivo()).toBe(false));
  });
  it("só \"true\" liga; qualquer outro valor mantém oculto", () => {
    comVariavel("true", () => expect(conteudoDoInfluenciadorAtivo()).toBe(true));
    for (const valor of ["", "1", "TRUE", "sim", "false"]) {
      comVariavel(valor, () => expect(conteudoDoInfluenciadorAtivo()).toBe(false));
    }
  });
});

describe("AdminContentPostFormSchema (equipe registra em nome do influenciador)", () => {
  const base = { type: "REEL", network: "INSTAGRAM", publishedAt: "2026-10-16" };

  it("exige o influenciador", () => {
    expect(AdminContentPostFormSchema.safeParse(base).success).toBe(false);
    expect(AdminContentPostFormSchema.safeParse({ ...base, influencerId: "" }).success).toBe(false);
  });
  it("aceita os mesmos campos do registro pelo influenciador", () => {
    const r = AdminContentPostFormSchema.parse({ ...base, influencerId: "ckabc", url: "", productId: "", note: "ok" });
    expect(r.influencerId).toBe("ckabc");
    expect(r.url).toBeUndefined();
    expect(r.productId).toBeUndefined();
  });
  it("recusa link que não é http(s)", () => {
    expect(AdminContentPostFormSchema.safeParse({ ...base, influencerId: "ckabc", url: "javascript:alert(1)" }).success).toBe(
      false,
    );
  });
});
