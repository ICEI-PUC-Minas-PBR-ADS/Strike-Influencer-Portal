import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sessaoAindaValida, versaoDoCookie } from "@/lib/auth/versaoDeSessao";

describe("versão de sessão do influenciador", () => {
  it("cookie antigo sem versão vale como 1 (transição sem deslogar ninguém)", () => {
    expect(versaoDoCookie(undefined)).toBe(1);
  });

  it("aceita inteiro positivo", () => {
    expect(versaoDoCookie(3)).toBe(3);
  });

  it.each([["zero", 0], ["negativo", -1], ["fração", 1.5], ["texto", "2"], ["nulo", null]])(
    "recusa versão inválida: %s",
    (_nome, valor) => {
      expect(versaoDoCookie(valor)).toBeNull();
    },
  );

  it("só vale com a mesma versão do banco", () => {
    expect(sessaoAindaValida(1, 1)).toBe(true);
    expect(sessaoAindaValida(1, 2)).toBe(false);
  });

  it("cookie antigo morre na primeira troca de senha", () => {
    expect(sessaoAindaValida(versaoDoCookie(undefined)!, 2)).toBe(false);
  });
});

describe("pontos que dependem da versão", () => {
  const ler = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8");

  it("trocar a senha sobe a versão e renova o cookie deste aparelho", () => {
    const rota = ler("src", "app", "api", "dashboard", "security", "route.ts");
    expect(rota).toContain("sessionVersion: { increment: 1 }");
    expect(rota).toContain("createInfluencerSession(");
  });

  it("a verificação da sessão compara a versão com o banco", () => {
    expect(ler("src", "lib", "auth", "dal.ts")).toContain("sessaoAindaValida(session.sv");
  });
});
