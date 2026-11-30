import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  encontrarColisoesDeEmail,
  normalizarEmail,
  normalizarEntradaDeEmail,
} from "@/lib/auth/normalizarEmail";

describe("normalizarEmail", () => {
  it("passa para minúsculas", () => {
    expect(normalizarEmail("Ana@Demo.STRIKE")).toBe("ana@demo.strike");
  });

  it("tira espaços, tabulação e quebra de linha das bordas", () => {
    expect(normalizarEmail("  ana@x.com\t\n")).toBe("ana@x.com");
  });

  it("não mexe no meio do endereço", () => {
    expect(normalizarEmail("ana.souza+cupom@x.com")).toBe("ana.souza+cupom@x.com");
  });

  it("é idempotente", () => {
    const uma = normalizarEmail(" Ana@X.com ");
    expect(normalizarEmail(uma)).toBe(uma);
  });
});

describe("normalizarEntradaDeEmail (para z.preprocess)", () => {
  it("normaliza texto", () => {
    expect(normalizarEntradaDeEmail(" Bruno@X.com")).toBe("bruno@x.com");
  });

  it("devolve o que não é texto sem alterar (o schema reclama do tipo)", () => {
    expect(normalizarEntradaDeEmail(null)).toBeNull();
    expect(normalizarEntradaDeEmail(undefined)).toBeUndefined();
    expect(normalizarEntradaDeEmail(42)).toBe(42);
  });
});

describe("encontrarColisoesDeEmail", () => {
  it("lista os grupos que colidiriam, na ordem original", () => {
    expect(
      encontrarColisoesDeEmail(["carla@x.com", "Ana@x.com", "CARLA@x.com", "bruno@x.com", " carla@X.com "]),
    ).toEqual([["carla@x.com", "CARLA@x.com", " carla@X.com "]]);
  });

  it("sem colisão devolve lista vazia, mesmo com e-mails fora do padrão", () => {
    expect(encontrarColisoesDeEmail(["Ana@x.com", "bruno@x.com"])).toEqual([]);
  });
});

/**
 * Garantia de que nenhuma rota volta a ler e-mail com z.email() cru (que não
 * normaliza): todo e-mail de formulário passa por emailSchema().
 */
describe("e-mail de formulário sempre normalizado", () => {
  function arquivos(pasta: string): string[] {
    return readdirSync(pasta).flatMap((nome) => {
      const caminho = join(pasta, nome);
      return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
    });
  }
  const fontes = arquivos(join(process.cwd(), "src")).filter(
    (c) => (c.endsWith(".ts") || c.endsWith(".tsx")) && !c.endsWith("emailSchema.ts"),
  );

  it("nenhum arquivo fora de emailSchema.ts usa z.email() direto", () => {
    const comEmailCru = fontes.filter((c) => readFileSync(c, "utf-8").includes("z.email()"));
    expect(comEmailCru).toEqual([]);
  });
});
