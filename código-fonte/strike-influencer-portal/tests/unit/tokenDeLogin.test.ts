import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { formatoDeTokenValido, gerarTokenDeLogin, hashTokenDeLogin } from "@/lib/auth/tokenDeLogin";

describe("token do link de acesso", () => {
  it("gera 43 caracteres base64url com o hash correspondente", () => {
    const { token, tokenHash } = gerarTokenDeLogin();
    expect(formatoDeTokenValido(token)).toBe(true);
    expect(tokenHash).toBe(hashTokenDeLogin(token));
  });

  it("o hash é SHA-256 em hexadecimal (64 caracteres) e não contém o token", () => {
    const { token, tokenHash } = gerarTokenDeLogin();
    expect(tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(tokenHash.includes(token)).toBe(false);
  });

  it("hash conhecido (vetor de teste do SHA-256)", () => {
    expect(hashTokenDeLogin("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("tokens diferentes a cada chamada", () => {
    const vistos = new Set(Array.from({ length: 50 }, () => gerarTokenDeLogin().token));
    expect(vistos.size).toBe(50);
  });

  it.each([
    ["vazio", ""],
    ["curto", "abc"],
    ["com caractere inválido", "a".repeat(42) + "="],
    ["longo demais", "a".repeat(44)],
    ["não é texto", 123],
    ["nulo", null],
  ])("formato inválido: %s", (_nome, valor) => {
    expect(formatoDeTokenValido(valor)).toBe(false);
  });
});

describe("fluxo do link mágico", () => {
  const raiz = process.cwd();
  const ler = (...partes: string[]) => readFileSync(join(raiz, ...partes), "utf-8");

  it("o GET de /api/login/verify não consome o token", () => {
    const rota = ler("src", "app", "api", "login", "verify", "route.ts");
    const get = rota.slice(rota.indexOf("export async function GET"), rota.indexOf("export async function POST"));
    expect(get.includes("consumirTokenDeLogin")).toBe(false);
    expect(rota).toContain("export async function POST");
  });

  it("o e-mail aponta para a página intermediária", () => {
    expect(ler("src", "lib", "auth", "magicLink.ts")).toContain("/login/entrar?token=");
  });

  it("o banco não guarda o token em texto puro", () => {
    const schema = ler("prisma", "schema.prisma");
    const modelo = schema.slice(schema.indexOf("model LoginToken"), schema.indexOf("model Coupon"));
    expect(modelo).toContain("tokenHash");
    expect(/\btoken\s+String/.test(modelo)).toBe(false);
  });
});
