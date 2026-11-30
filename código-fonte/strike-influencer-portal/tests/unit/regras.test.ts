import { describe, expect, it } from "vitest";
import { calculateCommission } from "@/lib/influencers/commission";
import { computeReturnWindow, sumOrdersInWindow } from "@/lib/shipments/returnWindow";
import { withPerformanceScore } from "@/lib/analytics/score";

describe("calculateCommission — arredondamento ao centavo (AR-05)", () => {
  it("meio centavo exato sobe, independentemente da origem da soma", () => {
    expect(calculateCommission(699.3)).toBe(34.97); // 34,965
    expect(calculateCommission(2937.9)).toBe(146.9); // 146,895
    expect(calculateCommission(1708.7)).toBe(85.44); // 85,435
  });
  it("soma de parcelas com ruído de float dá o mesmo que o valor exato", () => {
    const soma = [0.1, 0.2, 699.0].reduce((s, v) => s + v, 0); // 699.3000000000001
    expect(calculateCommission(soma)).toBe(calculateCommission(699.3));
  });
  it("valores redondos continuam exatos", () => {
    expect(calculateCommission(200)).toBe(10);
    expect(calculateCommission(0.01)).toBe(0); // 0,0005 → 0,00
    expect(calculateCommission(0.1)).toBe(0.01); // 0,005 → 0,01
  });
});

describe("computeReturnWindow (AR-05)", () => {
  it("começa à meia-noite de Brasília do dia do envio e termina N dias depois (fim exclusivo)", () => {
    const envio = new Date("2026-09-10T18:30:00-03:00");
    const janela = computeReturnWindow(envio, 30);
    expect(janela.start.toISOString()).toBe("2026-09-10T03:00:00.000Z");
    expect(janela.end.toISOString()).toBe("2026-10-10T03:00:00.000Z");
  });
  it("envio às 23h59 de Brasília ainda é do mesmo dia (não do dia seguinte em UTC)", () => {
    const janela = computeReturnWindow(new Date("2026-09-10T23:59:00-03:00"), 1);
    expect(janela.start.toISOString()).toBe("2026-09-10T03:00:00.000Z");
  });
});

describe("sumOrdersInWindow (AR-05)", () => {
  const janela = computeReturnWindow(new Date("2026-09-10T12:00:00-03:00"), 30);
  const pedido = (iso: string, valor: number, influencerId: string | null = "ana") => ({
    orderedAt: new Date(iso),
    valueTotal: valor,
    influencerId,
  });

  it("janela vazia: zero receita, zero pedidos", () => {
    expect(sumOrdersInWindow([], "ana", janela)).toEqual({ revenue: 0, orderCount: 0 });
  });
  it("pedido no primeiro instante do primeiro dia entra; no primeiro instante do dia seguinte ao último, não", () => {
    const pedidos = [
      pedido("2026-09-10T00:00:00-03:00", 100), // borda inicial: entra
      pedido("2026-09-09T23:59:59-03:00", 50), // antes do envio: fora
      pedido("2026-10-09T23:59:59-03:00", 30), // último instante do último dia: entra
      pedido("2026-10-10T00:00:00-03:00", 70), // fim exclusivo: fora
    ];
    expect(sumOrdersInWindow(pedidos, "ana", janela)).toEqual({ revenue: 130, orderCount: 2 });
  });
  it("pedido de outro influenciador ou sem cupom não conta", () => {
    const pedidos = [pedido("2026-09-15T10:00:00-03:00", 100, "bruno"), pedido("2026-09-15T10:00:00-03:00", 100, null)];
    expect(sumOrdersInWindow(pedidos, "ana", janela)).toEqual({ revenue: 0, orderCount: 0 });
  });
  it("aceita Decimal do Prisma (objeto com toString)", () => {
    const pedidos = [{ orderedAt: new Date("2026-09-15T10:00:00-03:00"), valueTotal: { toString: () => "19.90" }, influencerId: "ana" }];
    expect(sumOrdersInWindow(pedidos, "ana", janela).revenue).toBeCloseTo(19.9);
  });
});

describe("withPerformanceScore (AR-05)", () => {
  const linha = (revenue: number, orderCount: number, roi: number | null, conversionRate: number | null) => ({
    revenue,
    orderCount,
    roi: roi === null ? null : { ratio: roi, percent: (roi - 1) * 100 },
    conversionRate,
  });

  it("um influenciador só não tem com quem comparar: pontuação nula", () => {
    const [r] = withPerformanceScore([linha(100, 1, 2, 0.1)]);
    expect(r.score).toBeNull();
    expect(r.scoreBreakdown).toBeNull();
  });
  it("o melhor em tudo tira 100 e o pior tira 0", () => {
    const [melhor, pior] = withPerformanceScore([linha(1000, 10, 4, 0.5), linha(100, 1, 1, 0.1)]);
    expect(melhor.score).toBeCloseTo(100);
    expect(pior.score).toBeCloseTo(0);
    expect(melhor.scoreBreakdown).toEqual({ revenue: 100, orders: 100, roi: 100, conversion: 100 });
  });
  it("sem ROI nem conversão, o peso vai para receita e pedidos (não pontua zero)", () => {
    const [a, b] = withPerformanceScore([linha(1000, 1, null, null), linha(100, 10, null, null)]);
    // a: receita 100, pedidos 0 → (0,35×1 + 0,2×0) / 0,55; b: o inverso.
    expect(a.score).toBeCloseTo((0.35 / 0.55) * 100);
    expect(b.score).toBeCloseTo((0.2 / 0.55) * 100);
    expect(a.scoreBreakdown?.roi).toBeNull();
    expect(a.scoreBreakdown?.conversion).toBeNull();
  });
  it("empate total: todos com o mesmo valor pontuam igual", () => {
    const linhas = withPerformanceScore([linha(100, 1, 2, 0.1), linha(100, 1, 2, 0.1)]);
    expect(linhas[0].score).toBeCloseTo(linhas[1].score!);
  });
});
