import { describe, expect, it } from "vitest";
import { cpfValido, formatarCpf, somenteDigitosDoCpf } from "@/lib/shared/cpf";

describe("cpfValido", () => {
  it.each([
    ["com pontuação", "529.982.247-25"],
    ["só dígitos", "52998224725"],
    ["com espaços nas bordas", " 529.982.247-25 "],
    ["exemplo clássico", "111.444.777-35"],
    ["primeiro verificador 0", "123.456.789-09"],
    ["os dois verificadores 0", "987.654.321-00"],
    ["segundo exemplo válido", "390.533.447-05"],
  ])("aceita %s", (_nome, cpf) => {
    expect(cpfValido(cpf)).toBe(true);
  });

  it.each([
    ["primeiro verificador errado", "529.982.247-35"],
    ["segundo verificador errado", "529.982.247-26"],
    ["dígitos repetidos", "000.000.000-00"],
    ["dígitos repetidos (1)", "111.111.111-11"],
    ["curto", "529.982.247-2"],
    ["longo", "529.982.247-250"],
    ["letras", "529.982.247-2a"],
    ["vazio", ""],
  ])("recusa %s", (_nome, cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});

describe("formatação", () => {
  it("formata na forma canônica", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
    expect(formatarCpf(" 529.982.247-25")).toBe("529.982.247-25");
  });

  it("extrai só os dígitos", () => {
    expect(somenteDigitosDoCpf("529.982.247-25")).toBe("52998224725");
  });
});
