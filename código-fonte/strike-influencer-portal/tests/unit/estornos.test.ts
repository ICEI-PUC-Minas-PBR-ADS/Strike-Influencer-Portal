import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  calcularMarcaDeEstorno,
  countsAsRevenue,
  ehEstornoAposPagamento,
  EXCLUDED_FROM_REVENUE_STATUSES,
  normalizarStatus,
  statusLabelPt,
} from "@/lib/orders/orderStatus";
import { comissaoEmCentavos, paraCentavos } from "@/lib/influencers/commission";

describe("status que não contam como venda", () => {
  it.each([
    "waiting_payment", "cancelled", "canceled", "payment_cancelled",
    "refused", "refunded", "chargeback", "chargedback",
  ])("%s não conta", (status) => {
    expect(countsAsRevenue(status)).toBe(false);
  });

  it.each(["paid", "on_carriage", "invoiced", "delivered", "handling_products", "ready_for_shipping"])(
    "%s conta",
    (status) => {
      expect(countsAsRevenue(status)).toBe(true);
    },
  );

  it("status desconhecido continua contando (lista de exclusão)", () => {
    expect(countsAsRevenue("um_status_novo")).toBe(true);
  });

  it("ignora maiúsculas e espaços", () => {
    expect(countsAsRevenue(" Refunded ")).toBe(false);
    expect(normalizarStatus(" ChargeBack ")).toBe("chargeback");
  });

  it("a lista está toda em minúsculas (o filtro do banco diferencia)", () => {
    for (const s of EXCLUDED_FROM_REVENUE_STATUSES) expect(s).toBe(normalizarStatus(s));
  });

  it("rótulos em português para os novos status", () => {
    expect(statusLabelPt("refunded")).toBe("Estornado");
    expect(statusLabelPt("CHARGEBACK")).toBe("Chargeback");
  });
});

describe("calcularMarcaDeEstorno", () => {
  const agora = new Date("2026-10-06T12:00:00Z");
  const antes = new Date("2026-10-01T12:00:00Z");

  it("pedido novo nunca é estorno, mesmo chegando cancelado", () => {
    expect(calcularMarcaDeEstorno(null, "cancelled", null, agora)).toBeNull();
    expect(calcularMarcaDeEstorno(null, "paid", null, agora)).toBeNull();
  });

  it("pago → estornado marca agora", () => {
    expect(calcularMarcaDeEstorno("paid", "refunded", null, agora)).toEqual(agora);
  });

  it("já marcado mantém a primeira data", () => {
    expect(calcularMarcaDeEstorno("refunded", "chargeback", antes, agora)).toEqual(antes);
    expect(calcularMarcaDeEstorno("paid", "cancelled", antes, agora)).toEqual(antes);
  });

  it("voltou a contar limpa a marca", () => {
    expect(calcularMarcaDeEstorno("cancelled", "paid", antes, agora)).toBeNull();
  });

  it("aguardando pagamento → cancelado não é estorno (nunca contou)", () => {
    expect(calcularMarcaDeEstorno("waiting_payment", "cancelled", null, agora)).toBeNull();
  });

  it("continua contando não marca", () => {
    expect(calcularMarcaDeEstorno("paid", "delivered", null, agora)).toBeNull();
  });
});

describe("ehEstornoAposPagamento", () => {
  const pagoEm = new Date("2026-10-05T12:00:00Z");

  it("estorno depois do pagamento é sinalizado", () => {
    expect(ehEstornoAposPagamento(new Date("2026-10-06T00:00:00Z"), { paid: true, paidAt: pagoEm })).toBe(true);
  });

  it("estorno antes do pagamento não é (já saiu da comissão paga)", () => {
    expect(ehEstornoAposPagamento(new Date("2026-10-04T00:00:00Z"), { paid: true, paidAt: pagoEm })).toBe(false);
  });

  it("mês não pago, sem registro ou sem estorno: não sinaliza", () => {
    const depois = new Date("2026-10-06T00:00:00Z");
    expect(ehEstornoAposPagamento(depois, { paid: false, paidAt: null })).toBe(false);
    expect(ehEstornoAposPagamento(depois, null)).toBe(false);
    expect(ehEstornoAposPagamento(null, { paid: true, paidAt: pagoEm })).toBe(false);
  });
});

describe("dinheiro em centavos", () => {
  it("lê o texto do Decimal sem erro de ponto flutuante", () => {
    expect(paraCentavos("123.45")).toBe(12345);
    expect(paraCentavos("0.1")).toBe(10);
    expect(paraCentavos("100")).toBe(10000);
    expect(paraCentavos("19.999")).toBe(2000);
    expect(paraCentavos("0.125")).toBe(13);
    expect(paraCentavos("0.124")).toBe(12);
    expect(paraCentavos("-5.50")).toBe(-550);
  });

  it("aceita number e objetos com toString (Decimal)", () => {
    expect(paraCentavos(0.1 + 0.2)).toBe(30);
    expect(paraCentavos({ toString: () => "49.90" })).toBe(4990);
  });

  it("recusa texto que não é número", () => {
    expect(() => paraCentavos("abc")).toThrow();
  });

  it("comissão de 5% em centavos inteiros, meio centavo para cima", () => {
    expect(comissaoEmCentavos(12345)).toBe(617); // 617,25
    expect(comissaoEmCentavos(10)).toBe(1); // 0,5 → 1
    expect(comissaoEmCentavos(0)).toBe(0);
    expect(comissaoEmCentavos(19990)).toBe(1000); // 999,5 → 1000
  });
});

/** Nenhum arquivo fora de orderStatus.ts escreve nomes de status de pedido. */
describe("lista de status centralizada", () => {
  function arquivos(pasta: string): string[] {
    return readdirSync(pasta).flatMap((nome) => {
      const caminho = join(pasta, nome);
      return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
    });
  }
  // A semeadura de demonstração sorteia status de propósito; o resto não pode repetir a lista.
  const PERMITIDOS = ["orderStatus.ts", "demoSeed.ts"];
  const fontes = arquivos(join(process.cwd(), "src")).filter(
    (c) => /\.(ts|tsx)$/.test(c) && !PERMITIDOS.some((p) => c.endsWith(p)),
  );

  it("nenhum outro arquivo usa literais como 'refunded' ou 'cancelled'", () => {
    const literal = /["'](cancelled|canceled|refused|refunded|chargeback|chargedback|waiting_payment)["']/;
    expect(fontes.filter((c) => literal.test(readFileSync(c, "utf-8")))).toEqual([]);
  });
});
