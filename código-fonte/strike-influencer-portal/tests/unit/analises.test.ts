import { describe, expect, it } from "vitest";
import {
  BASE_MINIMA_DE_QUEDA,
  comparableRange,
  type LinhaParaAtencao,
  numeroCsv,
  periodKeyLabelPt,
  pontosDeAtencao,
  shortPeriodTick,
  textoCsv,
  variacao,
} from "@/lib/analytics/insights";
import { getMonthRangeBrazil } from "@/lib/dates/dateRanges";

describe("comparableRange: comparação justa com o período anterior", () => {
  const outubro = getMonthRangeBrazil("2026-10");
  const setembro = getMonthRangeBrazil("2026-09");

  it("mês em andamento compara com o mesmo ponto do mês anterior", () => {
    const agora = new Date("2026-10-09T12:00:00-03:00");
    const r = comparableRange(outubro, setembro, agora);
    expect(r.parcial).toBe(true);
    expect(r.start.toISOString()).toBe(setembro.start.toISOString());
    expect(r.end.toISOString()).toBe(new Date("2026-09-09T12:00:00-03:00").toISOString());
  });
  it("mês encerrado compara com o mês anterior inteiro", () => {
    const r = comparableRange(setembro, getMonthRangeBrazil("2026-08"), new Date("2026-10-09T12:00:00-03:00"));
    expect(r.parcial).toBe(false);
    expect(r.end.toISOString()).toBe(setembro.start.toISOString());
  });
  it("o corte nunca passa do fim do período anterior (31 de março contra fevereiro)", () => {
    const r = comparableRange(getMonthRangeBrazil("2027-03"), getMonthRangeBrazil("2027-02"), new Date("2027-03-31T20:00:00-03:00"));
    expect(r.end.toISOString()).toBe(getMonthRangeBrazil("2027-02").end.toISOString());
  });
});

describe("variacao", () => {
  it("alta, queda e estável", () => {
    expect(variacao(150, 100)).toEqual({ pct: 50, direcao: "alta" });
    expect(variacao(80, 100)).toEqual({ pct: -20, direcao: "queda" });
    expect(variacao(100.2, 100).direcao).toBe("estavel");
  });
  it("sem base anterior não inventa porcentagem", () => {
    expect(variacao(10, 0)).toEqual({ pct: null, direcao: "alta" });
    expect(variacao(0, 0)).toEqual({ pct: null, direcao: "estavel" });
  });
});

describe("rótulos de período", () => {
  it("por extenso", () => {
    expect(periodKeyLabelPt("month", "2026-10")).toBe("outubro de 2026");
    expect(periodKeyLabelPt("quarter", "2026-Q3")).toBe("3º trimestre de 2026");
    expect(periodKeyLabelPt("semiannual", "2026-H2")).toBe("2º semestre de 2026");
    expect(periodKeyLabelPt("year", "2026")).toBe("2026");
    expect(periodKeyLabelPt("week", "2026-W41")).toBe("semana de 05/10 a 11/10");
  });
  it("curtos para o eixo do gráfico", () => {
    expect(shortPeriodTick("month", "2026-10")).toBe("out/26");
    expect(shortPeriodTick("week", "2026-W07")).toBe("S7");
    expect(shortPeriodTick("quarter", "2026-Q3")).toBe("T3/26");
    expect(shortPeriodTick("semiannual", "2026-H1")).toBe("1ºS/26");
    expect(shortPeriodTick("year", "2026")).toBe("2026");
  });
});

describe("pontosDeAtencao", () => {
  const linha = (
    influencerId: string,
    revenue: number,
    orderCount: number,
    investment = 0,
    extra: Partial<LinhaParaAtencao> = {},
  ): LinhaParaAtencao => ({
    influencerId,
    name: influencerId.toUpperCase(),
    status: "ACTIVE",
    couponCode: `${influencerId}10`,
    revenue,
    orderCount,
    investment,
    ...extra,
  });
  const semExtras = { conteudosAguardando: 0, contatosVencidos: 0, estornos: { quantidade: 0, valor: 0 }, periodoEncerrado: false };

  it("período sem problema não mostra nada", () => {
    expect(pontosDeAtencao([linha("ana", 500, 3), linha("bia", 300, 2)], new Map(), semExtras)).toEqual([]);
  });
  it("ativo com cupom e sem pedido vira alerta; inativo e sem cupom não", () => {
    const pontos = pontosDeAtencao(
      [
        linha("ana", 0, 0),
        linha("bia", 0, 0, 0, { status: "INACTIVE" }),
        linha("caio", 0, 0, 0, { couponCode: null }),
        linha("dani", 200, 1),
      ],
      new Map(),
      semExtras,
    );
    const semVenda = pontos.find((p) => p.id === "sem-venda");
    expect(semVenda?.nomes).toEqual(["ANA"]);
    expect(semVenda?.titulo).toBe("1 influenciador ativo sem venda");
  });
  it("envio sem venda soma o investimento", () => {
    const pontos = pontosDeAtencao([linha("ana", 0, 0, 120), linha("bia", 0, 0, 80.5), linha("caio", 50, 1, 30)], new Map(), semExtras);
    const envio = pontos.find((p) => p.id === "envio-sem-retorno");
    expect(envio?.titulo.replace(/\s/g, " ")).toBe("R$ 200,50 em envios sem venda");
    expect(envio?.nomes).toEqual(["ANA", "BIA"]);
  });
  it("queda só conta acima da base mínima e abaixo da metade", () => {
    const antes = new Map([
      ["ana", { revenue: 1000 }],
      ["bia", { revenue: BASE_MINIMA_DE_QUEDA - 1 }],
      ["caio", { revenue: 1000 }],
    ]);
    const pontos = pontosDeAtencao([linha("ana", 400, 2), linha("bia", 0, 0, 0, { couponCode: null }), linha("caio", 600, 3)], antes, semExtras);
    expect(pontos.find((p) => p.id === "queda")?.nomes).toEqual(["ANA"]);
  });
  it("estornos, conteúdos e contatos vencidos aparecem com link", () => {
    const pontos = pontosDeAtencao([linha("ana", 100, 1)], new Map(), {
      conteudosAguardando: 2,
      contatosVencidos: 1,
      estornos: { quantidade: 1, valor: 99.9 },
      periodoEncerrado: true,
    });
    expect(pontos.map((p) => p.id)).toEqual(["estornos", "conteudos", "prospeccao"]);
    expect(pontos.find((p) => p.id === "prospeccao")?.href).toBe("/admin/prospects?followUp=1");
  });
  it("concentração só com 4 ou mais vendendo", () => {
    const tres = pontosDeAtencao([linha("a", 100, 1), linha("b", 100, 1), linha("c", 100, 1)], new Map(), semExtras);
    expect(tres.find((p) => p.id === "concentracao")).toBeUndefined();
    const quatro = pontosDeAtencao(
      [linha("a", 700, 1), linha("b", 100, 1), linha("c", 100, 1), linha("d", 100, 1)],
      new Map(),
      semExtras,
    );
    expect(quatro.find((p) => p.id === "concentracao")?.titulo).toBe("Os 3 maiores fazem 90% das vendas");
  });
});

describe("CSV para o Excel em português", () => {
  it("vírgula decimal e vazio para sem dado", () => {
    expect(numeroCsv(1234.5)).toBe("1234,50");
    expect(numeroCsv(3.14159, 1)).toBe("3,1");
    expect(numeroCsv(null)).toBe("");
    expect(numeroCsv(Number.NaN)).toBe("");
  });
  it("texto com ponto e vírgula ou aspas vai entre aspas; fórmula não executa", () => {
    expect(textoCsv("Ana; Souza")).toBe('"Ana; Souza"');
    expect(textoCsv('Ana "A"')).toBe('"Ana ""A"""');
    expect(textoCsv("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(textoCsv(null)).toBe("");
  });
});
