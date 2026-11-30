import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ler = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8");

describe("inscrição pública não revela se o e-mail existe", () => {
  const rota = ler("src", "app", "api", "influencers", "apply", "route.ts");
  const pagina = ler("src", "app", "inscricao", "page.tsx");

  it("a rota não responde email_taken", () => {
    expect(rota).not.toContain("email_taken");
  });

  it("a tela não tem mensagem de e-mail já cadastrado", () => {
    expect(pagina).not.toContain("email_taken");
    expect(pagina).not.toContain("Já existe um cadastro");
  });

  it("a confirmação é neutra", () => {
    expect(pagina).toContain("Se este e-mail puder ser cadastrado");
  });
});
