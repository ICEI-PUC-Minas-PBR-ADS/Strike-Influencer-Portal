import { describe, expect, it } from "vitest";
import {
  cupomBestfyData,
  ehCupomDaBestfy,
  pedidosComCodigo,
  PREFIXO_CUPOM_BESTFY,
} from "@/lib/checkout/cupomBestfy";

describe("cupom da Bestfy cadastrado à mão", () => {
  it("vira um Coupon com id próprio, que não colide com os ids da Yampi", () => {
    const dados = cupomBestfyData({ couponCode: "MARIA10", discountType: "percentage", discountValue: 10 });
    expect(dados).toEqual({
      yampiPromoId: `${PREFIXO_CUPOM_BESTFY}MARIA10`,
      code: "MARIA10",
      discountType: "percentage",
      discountValue: 10,
      active: true,
    });
    expect(ehCupomDaBestfy(dados.yampiPromoId)).toBe(true);
    expect(ehCupomDaBestfy("7731")).toBe(false);
    expect(ehCupomDaBestfy("demo-ANA10")).toBe(false);
  });
});

describe("vendas da Bestfy que chegaram antes do cupom existir", () => {
  const pedidos = [
    { id: "p1", transactionId: "t1" },
    { id: "p2", transactionId: "t2" },
    { id: "p3", transactionId: "t3" },
    { id: "p4", transactionId: "t4" },
  ];
  const codigos = new Map([
    ["t1", "PEDRAO"],
    ["t2", "pedrão"],
    ["t3", "OUTRO"],
  ]);

  it("liga só os pedidos com o mesmo código, sem diferenciar maiúsculas e acentos", () => {
    expect(pedidosComCodigo(pedidos, codigos, "PEDRÃO")).toEqual(["p1", "p2"]);
  });

  it("pedido sem cupom no aviso ou com outro código fica como está", () => {
    expect(pedidosComCodigo(pedidos, codigos, "NINGUEM")).toEqual([]);
  });
});
