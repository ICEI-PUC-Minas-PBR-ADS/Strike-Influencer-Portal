import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { VERSAO_POLITICA_PRIVACIDADE } from "@/lib/shared/privacidade";

const ler = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8");

describe("consentimento LGPD na inscrição", () => {
  const rota = ler("src", "app", "api", "influencers", "apply", "route.ts");
  const pagina = ler("src", "app", "inscricao", "page.tsx");

  it("a rota exige o aceite antes de gravar", () => {
    expect(rota).toContain('formData.get("aceitePrivacidade") !== "on"');
    expect(rota.indexOf('aceitePrivacidade") !== "on"')).toBeLessThan(rota.indexOf("prisma.influencer.create"));
  });

  it("grava data e versão do consentimento", () => {
    expect(rota).toContain("privacyConsentAt: new Date()");
    expect(rota).toContain("privacyPolicyVersion: VERSAO_POLITICA_PRIVACIDADE");
  });

  it("a rota usa o schema de inscrição (CPF pelos dígitos verificadores)", () => {
    expect(rota).toContain("InscricaoSchema.safeParse(");
    expect(ler("src", "lib", "influencers", "schemaInscricao.ts")).toContain(".refine(cpfValido)");
  });

  it("a tela tem a caixa obrigatória com link para a política", () => {
    expect(pagina).toContain('name="aceitePrivacidade"');
    expect(pagina).toContain('href="/privacidade"');
  });

  it("a política está marcada para revisão e mostra a versão", () => {
    const politica = ler("src", "app", "privacidade", "page.tsx");
    expect(politica).toContain("REVISAR COM JURÍDICO");
    expect(politica).toContain("VERSAO_POLITICA_PRIVACIDADE");
    expect(VERSAO_POLITICA_PRIVACIDADE.length).toBeGreaterThan(0);
  });
});
