import { describe, expect, it } from "vitest";
import { calculateCommission, COMMISSION_RATE } from "@/lib/influencers/commission";
import { computeShipmentInvestment } from "@/lib/shipments/investment";
import { resolveReturnWindowDays, DEFAULT_RETURN_WINDOW_DAYS } from "@/lib/shipments/returns";
import { computeRoi } from "@/lib/analytics/roi";

describe("calculateCommission", () => {
  it("aplica 5% sobre o valor dos produtos", () => {
    expect(calculateCommission(200)).toBeCloseTo(10);
    expect(COMMISSION_RATE).toBe(0.05);
  });
  it("valor zero dá comissão zero", () => {
    expect(calculateCommission(0)).toBe(0);
  });
});

describe("computeShipmentInvestment", () => {
  it("soma frete e itens (quantidade × custo unitário)", () => {
    const r = computeShipmentInvestment({
      shippingFee: 25,
      items: [
        { quantity: 2, unitCost: 50 },
        { quantity: 1, unitCost: 30.5 },
      ],
    });
    expect(r.itemsCost).toBeCloseTo(130.5);
    expect(r.shippingFee).toBe(25);
    expect(r.total).toBeCloseTo(155.5);
  });
  it("aceita Decimal do Prisma (objeto com toString)", () => {
    const decimal = { toString: () => "19.90" };
    const r = computeShipmentInvestment({ shippingFee: decimal, items: [{ quantity: 1, unitCost: decimal }] });
    expect(r.total).toBeCloseTo(39.8);
  });
  it("envio sem itens custa só o frete", () => {
    expect(computeShipmentInvestment({ shippingFee: 12, items: [] }).total).toBe(12);
  });
});

describe("computeRoi", () => {
  it("investimento zero não divide: ROI nulo", () => {
    expect(computeRoi(100, 0)).toBeNull();
    expect(computeRoi(100, -5)).toBeNull();
  });
  it("calcula razão e percentual", () => {
    const roi = computeRoi(300, 100);
    expect(roi?.ratio).toBeCloseTo(3);
    expect(roi?.percent).toBeCloseTo(200);
  });
  it("prejuízo dá percentual negativo", () => {
    expect(computeRoi(50, 100)?.percent).toBeCloseTo(-50);
  });
});

describe("resolveReturnWindowDays", () => {
  it("aceita inteiro entre 1 e 365", () => {
    expect(resolveReturnWindowDays("45")).toBe(45);
    expect(resolveReturnWindowDays("1")).toBe(1);
    expect(resolveReturnWindowDays("365")).toBe(365);
  });
  it.each(["0", "366", "-7", "abc", "30.5", ""])(
    "%j cai no padrão de %i dias",
    (bruto) => {
      expect(resolveReturnWindowDays(bruto as string)).toBe(DEFAULT_RETURN_WINDOW_DAYS);
    },
  );
  it("parâmetro ausente cai no padrão", () => {
    expect(resolveReturnWindowDays(undefined)).toBe(DEFAULT_RETURN_WINDOW_DAYS);
  });
});
