import { describe, expect, it } from "vitest";
import { encontrarCupomPorCodigo, normalizarCodigoCupom } from "@/lib/checkout/codigoCupom";
import { mapBestfyAviso, semDadosPessoais } from "@/lib/bestfy/mapAviso";
import {
  countsAsRevenue,
  ehAguardandoPagamento,
  statusBestfyConhecido,
  statusDaBestfy,
} from "@/lib/orders/orderStatus";

/**
 * Fixtures na forma dos avisos reais da Strike (28/10/2026) e do modelo da
 * documentação da Bestfy. Dados pessoais fictícios.
 */
const avisoComCupom = {
  companyId: "empresa-1",
  status: "PAID",
  paymentMethod: "PIX",
  transactionId: "01a17f66-5e75-b764-f3bb-901ed853d075",
  customerEmail: "cliente@example.com",
  customer: { name: "Cliente Teste", email: "cliente@example.com", cpfCnpj: "11144477735" },
  coupon: { code: "PEDRAO", discountInCents: 990 },
  discounts: { couponInCents: 990, paymentMethodInCents: 495, automaticInCents: 0, totalInCents: 1485 },
  cartItems: [
    {
      type: "PRODUCT",
      productId: "prod-1",
      productName: "Camiseta Oversized - Essential",
      variantId: null,
      productQuantity: 1,
      productPriceInCents: 9900,
    },
  ],
  utms: { utm_source: "pedrao", utm_campaign: "camiseta-oversized-essential" },
};

const avisoSemCupom = {
  status: "PENDING",
  cartItems: [
    {
      type: "PRODUCT",
      productId: "prod-2",
      productName: "Coqueteleira TitaniumPro Preta - Guris do Low",
      variantId: null,
      productQuantity: 1,
      productPriceInCents: 3490,
    },
  ],
  companyId: "empresa-1",
  customerEmail: "cliente@example.com",
  paymentMethod: "PIX",
  transactionId: "01a182b6-37b4-5b8d-0ef6-38d402fc9930",
};

const quando = new Date("2026-10-28T13:32:28.244Z");

describe("mapBestfyAviso", () => {
  it("converte centavos, separa produtos e desconto e guarda o código do cupom", () => {
    const pedido = mapBestfyAviso(avisoComCupom, quando);
    expect(pedido).not.toBeNull();
    expect(pedido?.externalId).toBe("bestfy:01a17f66-5e75-b764-f3bb-901ed853d075");
    expect(pedido?.status).toBe("paid");
    // Comissão sai de valueProducts (só produtos, sem frete), como na Yampi.
    expect(pedido?.valueProducts).toBe(99);
    expect(pedido?.valueDiscount).toBe(14.85);
    expect(pedido?.valueTotal).toBe(84.15);
    expect(pedido?.couponId).toBeNull();
    expect(pedido?.couponCode).toBe("PEDRAO");
    expect(pedido?.orderedAt).toBe(quando);
    expect(pedido?.items).toEqual([
      { itemKey: "prod-1", productRef: "prod-1", title: "Camiseta Oversized - Essential", quantity: 1, unitValue: 99 },
    ]);
  });

  it("sem cupom: pedido sem código e sem desconto", () => {
    const pedido = mapBestfyAviso(avisoSemCupom, quando);
    expect(pedido?.couponCode).toBeNull();
    expect(pedido?.valueProducts).toBe(34.9);
    expect(pedido?.valueDiscount).toBe(0);
    expect(pedido?.valueTotal).toBe(34.9);
    expect(pedido?.status).toBe(statusDaBestfy("PENDING"));
  });

  it("multiplica preço pela quantidade e não deixa o desconto passar do valor dos produtos", () => {
    const pedido = mapBestfyAviso(
      {
        ...avisoComCupom,
        discounts: { totalInCents: 999999 },
        cartItems: [
          { productId: "a", productName: "A", productQuantity: 2, productPriceInCents: 1000 },
          { productId: "a", productName: "A", productQuantity: 1, productPriceInCents: 1000 },
        ],
      },
      quando,
    );
    expect(pedido?.valueProducts).toBe(30);
    expect(pedido?.valueDiscount).toBe(30);
    expect(pedido?.valueTotal).toBe(0);
    // Mesmo produto duas vezes: chaves diferentes para não juntar as linhas.
    expect(pedido?.items.map((i) => i.itemKey)).toEqual(["a", "a#2"]);
  });

  it("usa o desconto do cupom quando o aviso não traz o total de descontos", () => {
    const semTotal = { ...avisoComCupom, discounts: undefined };
    expect(mapBestfyAviso(semTotal, quando)?.valueDiscount).toBe(9.9);
  });

  it("devolve null sem transactionId, sem status ou sem itens com preço", () => {
    expect(mapBestfyAviso({ ...avisoComCupom, transactionId: undefined }, quando)).toBeNull();
    expect(mapBestfyAviso({ ...avisoComCupom, status: "" }, quando)).toBeNull();
    expect(mapBestfyAviso({ ...avisoComCupom, cartItems: [] }, quando)).toBeNull();
    expect(
      mapBestfyAviso({ ...avisoComCupom, cartItems: [{ productName: "X", productPriceInCents: "10" }] }, quando),
    ).toBeNull();
  });
});

describe("status da Bestfy", () => {
  it("só pagamento confirmado conta como venda", () => {
    expect(countsAsRevenue(statusDaBestfy("PAID"))).toBe(true);
    for (const s of ["PENDING", "REFUNDED", "CHARGEBACK", "CANCELED", "EXPIRED", "REFUSED", "IN_PROTEST"]) {
      expect(countsAsRevenue(statusDaBestfy(s))).toBe(false);
    }
  });

  it("status desconhecido não conta e é sinalizado", () => {
    expect(statusBestfyConhecido("UM_STATUS_NOVO")).toBe(false);
    expect(countsAsRevenue(statusDaBestfy("UM_STATUS_NOVO"))).toBe(false);
    expect(ehAguardandoPagamento(statusDaBestfy("UM_STATUS_NOVO"))).toBe(true);
    expect(statusBestfyConhecido("constructor")).toBe(false);
  });

  it("estorno da Bestfy cai no mesmo status de estorno da Yampi", () => {
    expect(statusDaBestfy("REFUNDED")).toBe(statusDaBestfy("refunded"));
    expect(ehAguardandoPagamento(statusDaBestfy("PENDING"))).toBe(true);
    expect(ehAguardandoPagamento(statusDaBestfy("PAID"))).toBe(false);
  });
});

describe("dados pessoais", () => {
  it("o aviso é gravado sem nome, CPF e e-mail do cliente", () => {
    const limpo = semDadosPessoais(avisoComCupom);
    expect(limpo).not.toHaveProperty("customer");
    expect(limpo).not.toHaveProperty("customerEmail");
    expect(limpo.transactionId).toBe(avisoComCupom.transactionId);
    expect(limpo.coupon).toEqual(avisoComCupom.coupon);
    // Não altera o objeto original.
    expect(avisoComCupom).toHaveProperty("customer");
  });
});

describe("código do cupom", () => {
  const cupons = [
    { id: "1", code: "PEDRÃO" },
    { id: "2", code: "Kllegari" },
    { id: "3", code: "barauna" },
  ];

  it("ignora maiúsculas, acentos e espaços nas pontas", () => {
    expect(normalizarCodigoCupom(" PEDRÃO ")).toBe("pedrao");
    expect(encontrarCupomPorCodigo(cupons, "PEDRAO")?.id).toBe("1");
    expect(encontrarCupomPorCodigo(cupons, "kllegari")?.id).toBe("2");
    expect(encontrarCupomPorCodigo(cupons, "BARAUNA")?.id).toBe("3");
  });

  it("código desconhecido ou vazio não liga a nenhum cupom", () => {
    expect(encontrarCupomPorCodigo(cupons, "OUTRO")).toBeNull();
    expect(encontrarCupomPorCodigo(cupons, "   ")).toBeNull();
  });
});
