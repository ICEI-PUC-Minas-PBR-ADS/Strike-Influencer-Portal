import { describe, expect, it } from "vitest";
import { semeaduraDemoPermitida } from "@/lib/demo/demoMode";

const VARIAVEIS = ["YAMPI_ALIAS", "YAMPI_USER_TOKEN", "YAMPI_SECRET_KEY", "BLOQUEAR_SEMEADURA_DEMO"] as const;

/** Roda `fn` com as variáveis dadas (as outras ausentes) e restaura o ambiente no fim. */
function comAmbiente(valores: Partial<Record<(typeof VARIAVEIS)[number], string>>, fn: () => void) {
  const originais = Object.fromEntries(VARIAVEIS.map((v) => [v, process.env[v]]));
  try {
    for (const v of VARIAVEIS) {
      if (valores[v] === undefined) delete process.env[v];
      else process.env[v] = valores[v];
    }
    fn();
  } finally {
    for (const v of VARIAVEIS) {
      if (originais[v] === undefined) delete process.env[v];
      else process.env[v] = originais[v];
    }
  }
}

describe("semeaduraDemoPermitida (botão que apaga o banco)", () => {
  it("modo demonstração sem bloqueio: permitida (ambiente de testes)", () => {
    comAmbiente({}, () => expect(semeaduraDemoPermitida()).toBe(true));
  });
  it("produção ainda sem Yampi, com o bloqueio: recusada", () => {
    comAmbiente({ BLOQUEAR_SEMEADURA_DEMO: "true" }, () => expect(semeaduraDemoPermitida()).toBe(false));
  });
  it("com a Yampi configurada: nunca, com ou sem bloqueio", () => {
    const yampi = { YAMPI_ALIAS: "loja", YAMPI_USER_TOKEN: "t", YAMPI_SECRET_KEY: "s" };
    comAmbiente(yampi, () => expect(semeaduraDemoPermitida()).toBe(false));
    comAmbiente({ ...yampi, BLOQUEAR_SEMEADURA_DEMO: "true" }, () => expect(semeaduraDemoPermitida()).toBe(false));
  });
});
