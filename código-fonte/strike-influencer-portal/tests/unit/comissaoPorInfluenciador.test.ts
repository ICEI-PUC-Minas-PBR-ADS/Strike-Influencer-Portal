import { describe, expect, it } from "vitest";
import { buildInfluencerMetrics } from "@/lib/analytics/analytics";
import {
  calculateCommission,
  comissaoEmCentavos,
  formatarTaxa,
  mesDe,
  mesesDoIntervalo,
  percentualParaPontosBase,
  TAXA_PADRAO_PONTOS_BASE,
  taxaNoMes,
} from "@/lib/influencers/commission";
import { getMonthRangeBrazil } from "@/lib/dates/dateRanges";

describe("taxa de comissão por influenciador", () => {
  const linhas = [
    { month: "2026-10", rateBasisPoints: 750 },
    { month: "2026-12", rateBasisPoints: 1000 },
  ];

  it("sem taxa própria vale a padrão de 5%", () => {
    expect(TAXA_PADRAO_PONTOS_BASE).toBe(500);
    expect(taxaNoMes([], "2026-10")).toBe(500);
  });

  it("vale do mês em que foi salva em diante; meses anteriores mantêm a anterior", () => {
    expect(taxaNoMes(linhas, "2026-09")).toBe(500);
    expect(taxaNoMes(linhas, "2026-10")).toBe(750);
    expect(taxaNoMes(linhas, "2026-11")).toBe(750);
    expect(taxaNoMes(linhas, "2027-03")).toBe(1000);
  });

  it("a comissão usa a taxa dada, com o mesmo arredondamento ao centavo", () => {
    expect(calculateCommission(200)).toBe(10);
    expect(calculateCommission(200, 750)).toBe(15);
    expect(calculateCommission(699.3, 750)).toBe(52.45); // 52,4475
    expect(comissaoEmCentavos(12345, 1000)).toBe(1235); // 1234,5 → 1235
    expect(comissaoEmCentavos(12345)).toBe(617);
  });

  it("escreve a taxa como percentual brasileiro", () => {
    expect(formatarTaxa(500)).toBe("5%");
    expect(formatarTaxa(750)).toBe("7,5%");
    expect(formatarTaxa(1225)).toBe("12,25%");
  });
});

describe("percentual digitado no formulário", () => {
  it("aceita vírgula, ponto e o sinal de %", () => {
    expect(percentualParaPontosBase("7,5")).toBe(750);
    expect(percentualParaPontosBase("7.5")).toBe(750);
    expect(percentualParaPontosBase(" 10 % ")).toBe(1000);
    expect(percentualParaPontosBase("12,25")).toBe(1225);
    expect(percentualParaPontosBase("0")).toBe(0);
    expect(percentualParaPontosBase("100")).toBe(10000);
  });

  it("recusa vazio, negativo, acima de 100, texto e mais de duas casas", () => {
    for (const invalido of ["", "-1", "100,5", "101", "abc", "7,555", "1e2", "5,"]) {
      expect(percentualParaPontosBase(invalido)).toBeNull();
    }
  });
});

describe("meses de um período", () => {
  it("separa o período por mês, no fuso de Brasília", () => {
    const { start } = getMonthRangeBrazil("2026-09");
    const { end } = getMonthRangeBrazil("2026-11");
    const meses = mesesDoIntervalo(start, end);
    expect(meses.map((m) => m.key)).toEqual(["2026-09", "2026-10", "2026-11"]);
    expect(meses[0].start.getTime()).toBe(start.getTime());
    expect(meses[2].end.getTime()).toBe(end.getTime());
  });

  it("recorta as pontas de um período que começa e termina no meio do mês", () => {
    const inicio = new Date("2026-10-28T00:00:00-03:00");
    const fim = new Date("2026-11-04T00:00:00-03:00");
    const meses = mesesDoIntervalo(inicio, fim);
    expect(meses.map((m) => m.key)).toEqual(["2026-10", "2026-11"]);
    expect(meses[0].start.getTime()).toBe(inicio.getTime());
    expect(meses[0].end.getTime()).toBe(getMonthRangeBrazil("2026-11").start.getTime());
    expect(meses[1].end.getTime()).toBe(fim.getTime());
  });

  it("o mês de um instante segue o horário de Brasília na virada", () => {
    // 01/11 às 01h UTC ainda é 31/10 em Brasília.
    expect(mesDe(new Date("2026-11-01T01:00:00Z"))).toBe("2026-10");
    expect(mesDe(new Date("2026-11-01T03:00:00Z"))).toBe("2026-11");
  });

  it("período vazio não tem meses", () => {
    const instante = new Date("2026-10-10T12:00:00-03:00");
    expect(mesesDoIntervalo(instante, instante)).toEqual([]);
  });
});

describe("Análises com a taxa de cada influenciador", () => {
  const ana = { id: "ana", name: "Ana", email: "ana@x.com", status: "ACTIVE", coupon: { id: "c1", code: "ANA" } };
  const totais = new Map([["c1", { revenue: 300, productValue: 200, discount: 0, orderCount: 2 }]]);

  it("usa a comissão já calculada quando vem", () => {
    const [linha] = buildInfluencerMetrics([ana], totais, new Map(), new Map(), new Map([["ana", 15]]));
    expect(linha.commission).toBe(15);
  });

  it("sem o mapa, continua com a taxa padrão", () => {
    const [linha] = buildInfluencerMetrics([ana], totais, new Map());
    expect(linha.commission).toBe(10);
  });
});
