import { describe, expect, it } from "vitest";
import { buildInfluencerMetrics } from "@/lib/analytics/analytics";

const ana = { id: "i-ana", name: "Ana", email: "ana@x", status: "ACTIVE", coupon: { id: "c-ana", code: "ANA10" } };
const bia = { id: "i-bia", name: "Bia", email: "bia@x", status: "INACTIVE", coupon: null };

describe("buildInfluencerMetrics (TD-02: somas vindas do banco)", () => {
  it("junta pedidos e cliques por influenciador e deriva ticket médio, comissão e conversão", () => {
    const [linha] = buildInfluencerMetrics(
      [ana],
      new Map([["c-ana", { revenue: 300, productValue: 200, discount: 0, orderCount: 2 }]]),
      new Map([["i-ana", 8]]),
    );
    expect(linha.couponCode).toBe("ANA10");
    expect(linha.revenue).toBe(300);
    expect(linha.orderCount).toBe(2);
    expect(linha.averageOrderValue).toBe(150);
    expect(linha.commission).toBeCloseTo(10);
    expect(linha.clicks).toBe(8);
    expect(linha.conversionRate).toBeCloseTo(0.25);
  });

  it("influenciador sem cupom ou sem pedido no período fica zerado, não some da lista", () => {
    const linhas = buildInfluencerMetrics([ana, bia], new Map(), new Map());
    expect(linhas).toHaveLength(2);
    for (const linha of linhas) {
      expect(linha.revenue).toBe(0);
      expect(linha.orderCount).toBe(0);
      expect(linha.averageOrderValue).toBe(0);
      expect(linha.commission).toBe(0);
    }
    expect(linhas[1].couponCode).toBeNull();
  });

  it("sem cliques a conversão é 'sem dado' (null), não zero", () => {
    const [linha] = buildInfluencerMetrics(
      [ana],
      new Map([["c-ana", { revenue: 50, productValue: 50, discount: 0, orderCount: 1 }]]),
      new Map(),
    );
    expect(linha.clicks).toBe(0);
    expect(linha.conversionRate).toBeNull();
  });

  it("junta o conteúdo conferido; sem conteúdo fica zero", () => {
    const [comConteudo, semConteudo] = buildInfluencerMetrics(
      [ana, bia],
      new Map(),
      new Map(),
      new Map([["i-ana", { count: 3, points: 6 }]]),
    );
    expect(comConteudo.contentCount).toBe(3);
    expect(comConteudo.contentPoints).toBe(6);
    expect(semConteudo.contentCount).toBe(0);
    expect(semConteudo.contentPoints).toBe(0);
  });

  it("preserva a ordem dos influenciadores recebidos", () => {
    const linhas = buildInfluencerMetrics([bia, ana], new Map(), new Map());
    expect(linhas.map((l) => l.influencerId)).toEqual(["i-bia", "i-ana"]);
  });
});
