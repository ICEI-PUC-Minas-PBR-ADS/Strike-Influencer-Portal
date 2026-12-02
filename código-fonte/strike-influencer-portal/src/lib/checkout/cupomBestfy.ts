import { normalizarCodigoCupom } from "@/lib/checkout/codigoCupom";

/**
 * Cupom criado na Bestfy e cadastrado à mão no portal (a Bestfy não tem lista
 * de cupons consultável aqui). Funções puras, sem Prisma.
 *
 * `Coupon.yampiPromoId` guarda o id do cupom no checkout de origem e precisa
 * ser único; para cupom da Bestfy ele vira o prefixo + o código, que nunca
 * colide com o id numérico de um cupom da Yampi. A sincronização diária da
 * Yampi só atualiza cupons pelo id dela, então não mexe nestes.
 */
export const PREFIXO_CUPOM_BESTFY = "bestfy-";

export interface CupomBestfyInput {
  couponCode: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
}

/** Dados para gravar em `Coupon` a partir do que o admin digitou. */
export function cupomBestfyData(input: CupomBestfyInput) {
  return {
    yampiPromoId: `${PREFIXO_CUPOM_BESTFY}${input.couponCode}`,
    code: input.couponCode,
    discountType: input.discountType,
    discountValue: input.discountValue,
    active: true,
  };
}

/** O cupom foi cadastrado à mão como cupom da Bestfy (não veio da Yampi)? */
export function ehCupomDaBestfy(yampiPromoId: string): boolean {
  return yampiPromoId.startsWith(PREFIXO_CUPOM_BESTFY);
}

/**
 * Pedidos da Bestfy, ainda sem dono, cujo aviso traz o código `codigo` (sem
 * diferenciar maiúsculas e acentos). Serve para ligar ao cupom recém-cadastrado
 * as vendas que chegaram antes da aprovação.
 */
export function pedidosComCodigo(
  pedidos: readonly { id: string; transactionId: string }[],
  codigoPorTransacao: ReadonlyMap<string, string>,
  codigo: string,
): string[] {
  const procurado = normalizarCodigoCupom(codigo);
  return pedidos
    .filter((pedido) => {
      const doAviso = codigoPorTransacao.get(pedido.transactionId);
      return doAviso !== undefined && normalizarCodigoCupom(doAviso) === procurado;
    })
    .map((pedido) => pedido.id);
}
