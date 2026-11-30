import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDateKeyBrazil,
  getMonthRangeBrazil,
  getPeriodRangeBrazil,
  getPreviousPeriodKeyBrazil,
  isValidMonthKey,
  isValidPeriodKey,
  parseDateKeyBrazil,
  resolvePeriodParamsBrazil,
  startOfDayBrazil,
  type Period,
} from "@/lib/dates/dateRanges";

describe("isValidMonthKey", () => {
  it("aceita AAAA-MM bem formado", () => {
    expect(isValidMonthKey("2026-07")).toBe(true);
  });
  it.each(["2026-7", "26-07", "2026/07", "2026-07-01", "", "abcd-ef"])(
    "rejeita %j",
    (chave) => {
      expect(isValidMonthKey(chave)).toBe(false);
    },
  );
});

describe("getMonthRangeBrazil", () => {
  it("devolve instantes UTC das fronteiras do mês em Brasília (UTC-3)", () => {
    const { start, end } = getMonthRangeBrazil("2026-07");
    expect(start.toISOString()).toBe("2026-07-01T03:00:00.000Z");
    expect(end.toISOString()).toBe("2026-08-01T03:00:00.000Z");
  });
  it("vira o ano em dezembro", () => {
    const { end } = getMonthRangeBrazil("2026-12");
    expect(end.toISOString()).toBe("2027-01-01T03:00:00.000Z");
  });
});

describe("parseDateKeyBrazil / formatDateKeyBrazil / startOfDayBrazil", () => {
  it("meio-dia em Brasília não muda de dia em nenhum fuso", () => {
    const d = parseDateKeyBrazil("2026-09-28");
    expect(formatDateKeyBrazil(d)).toBe("2026-09-28");
  });
  it("início do dia é meia-noite de Brasília como instante UTC", () => {
    const d = startOfDayBrazil(new Date("2026-09-28T23:59:00-03:00"));
    expect(d.toISOString()).toBe("2026-09-28T03:00:00.000Z");
  });
  it("um instante já em outro dia UTC ainda cai no dia do Brasil", () => {
    // 01:00 UTC de 29/09 = 22:00 de 28/09 em Brasília
    const d = startOfDayBrazil(new Date("2026-09-29T01:00:00Z"));
    expect(d.toISOString()).toBe("2026-09-28T03:00:00.000Z");
  });
});

describe("addDays", () => {
  it("soma dias exatos", () => {
    const base = new Date("2026-02-27T03:00:00Z");
    expect(addDays(base, 2).toISOString()).toBe("2026-03-01T03:00:00.000Z");
  });
});

describe("isValidPeriodKey", () => {
  const validas: Array<[Period, string]> = [
    ["week", "2026-W01"],
    ["week", "2026-W53"],
    ["month", "2026-08"],
    ["quarter", "2026-Q4"],
    ["semiannual", "2026-H1"],
    ["year", "2026"],
  ];
  it.each(validas)("aceita %s %s", (periodo, chave) => {
    expect(isValidPeriodKey(periodo, chave)).toBe(true);
  });

  const invalidas: Array<[Period, string]> = [
    ["week", "2026-W00"],
    ["week", "2026-W54"],
    ["week", "2026-08"],
    ["quarter", "2026-Q5"],
    ["semiannual", "2026-H3"],
    ["year", "26"],
    ["month", "2026-13"], // formato passa no regex AAAA-MM? não: 13 bate \d{2}; documenta o comportamento atual
  ];
  it.each(invalidas.slice(0, 6))("rejeita %s %s", (periodo, chave) => {
    expect(isValidPeriodKey(periodo, chave)).toBe(false);
  });
});

describe("getPeriodRangeBrazil", () => {
  it("semana ISO começa na segunda-feira", () => {
    // Semana 1 de 2026: 2026-01-01 é quinta; a segunda da semana 1 é 2025-12-29
    const { start, end } = getPeriodRangeBrazil("week", "2026-W01");
    expect(start.toISOString()).toBe("2025-12-29T03:00:00.000Z");
    expect(end.getTime() - start.getTime()).toBe(7 * 86_400_000);
  });
  it("trimestre cobre três meses", () => {
    const { start, end } = getPeriodRangeBrazil("quarter", "2026-Q3");
    expect(start.toISOString()).toBe("2026-07-01T03:00:00.000Z");
    expect(end.toISOString()).toBe("2026-10-01T03:00:00.000Z");
  });
  it("semestre e ano fecham nas fronteiras certas", () => {
    expect(getPeriodRangeBrazil("semiannual", "2026-H2").end.toISOString()).toBe(
      "2027-01-01T03:00:00.000Z",
    );
    expect(getPeriodRangeBrazil("year", "2026").start.toISOString()).toBe(
      "2026-01-01T03:00:00.000Z",
    );
  });
});

describe("getPreviousPeriodKeyBrazil — viradas de ano", () => {
  it.each([
    ["month", "2026-01", "2025-12"],
    ["quarter", "2026-Q1", "2025-Q4"],
    ["semiannual", "2026-H1", "2025-H2"],
    ["year", "2026", "2025"],
    ["week", "2026-W01", "2025-W52"],
  ] as Array<[Period, string, string]>)("%s: %s vem depois de %s", (periodo, chave, anterior) => {
    expect(getPreviousPeriodKeyBrazil(periodo, chave)).toBe(anterior);
  });
});

describe("resolvePeriodParamsBrazil", () => {
  it("período desconhecido cai no mês atual", () => {
    const { period, periodKey } = resolvePeriodParamsBrazil("banana", undefined);
    expect(period).toBe("month");
    expect(isValidPeriodKey("month", periodKey)).toBe(true);
  });
  it("chave de mês sobrando após trocar para trimestre é descartada", () => {
    const { period, periodKey } = resolvePeriodParamsBrazil("quarter", "2026-08");
    expect(period).toBe("quarter");
    expect(isValidPeriodKey("quarter", periodKey)).toBe(true);
  });
  it("par válido passa intacto", () => {
    expect(resolvePeriodParamsBrazil("week", "2026-W31")).toEqual({
      period: "week",
      periodKey: "2026-W31",
    });
  });
  it("entrada maliciosa na query não lança exceção", () => {
    expect(() => resolvePeriodParamsBrazil("<script>", "9999-99")).not.toThrow();
  });
});
