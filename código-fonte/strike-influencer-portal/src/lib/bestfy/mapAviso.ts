import type { CheckoutOrder } from "@/lib/checkout/types";
import { statusDaBestfy } from "@/lib/orders/orderStatus";
import type { ItemNormalizado } from "@/lib/yampi/extractItems";

/**
 * Aviso do webhook da Bestfy → pedido interno. Funções puras, sem Prisma.
 *
 * Forma confirmada em avisos reais da Strike (28/10/2026) e no modelo da
 * documentação: `transactionId`, `status` (PENDING, PAID, REFUNDED...),
 * `cartItems[]` com `productPriceInCents` e `productQuantity`, e, quando a
 * compra usa cupom, `coupon.code` e `discounts.totalInCents`. Valores sempre
 * em centavos inteiros.
 *
 * O aviso não traz frete. Por isso `valueTotal` é produtos menos descontos, e
 * a comissão, como na Yampi, sai de `valueProducts` (só os produtos).
 */

/**
 * Prefixo do id do pedido. `Order.yampiOrderId` guarda o id externo de
 * qualquer checkout; o prefixo impede colisão com os ids numéricos da Yampi.
 */
export const PREFIXO_PEDIDO_BESTFY = "bestfy:";

/** Campos com dados pessoais do cliente: nunca são gravados (LGPD). */
const CAMPOS_PESSOAIS = ["customer", "customerEmail"];

/** Cópia do aviso sem os dados pessoais do cliente, para gravar em BestfyEvento. */
export function semDadosPessoais(aviso: Record<string, unknown>): Record<string, unknown> {
  const copia = { ...aviso };
  for (const campo of CAMPOS_PESSOAIS) delete copia[campo];
  return copia;
}

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() !== "" ? valor.trim().slice(0, 200) : null;
}

function objeto(valor: unknown): Record<string, unknown> | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

/** Centavos inteiros e não negativos; qualquer outra coisa vira null. */
function centavos(valor: unknown): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 ? valor : null;
}

/** Status do aviso como a Bestfy mandou (antes da tradução para o vocabulário interno). */
export function statusDoAviso(aviso: Record<string, unknown>): string | null {
  return texto(aviso.status) ?? texto(aviso.transactionStatus);
}

/** Código do cupom usado na compra, se houver. */
export function cupomDoAviso(aviso: Record<string, unknown>): string | null {
  return texto(objeto(aviso.coupon)?.code);
}

interface ItemComCentavos extends ItemNormalizado {
  centavosUnitario: number;
}

/**
 * Itens do carrinho. `productPriceInCents` é o preço unitário (o modelo da
 * documentação traz quantidade 1 e o preço cheio do produto). A chave do item
 * é o produto + variante; repetições no mesmo pedido ganham um sufixo, para a
 * gravação idempotente (orderId + itemKey) não juntar linhas diferentes.
 */
function itensDoAviso(aviso: Record<string, unknown>): ItemComCentavos[] {
  if (!Array.isArray(aviso.cartItems)) return [];
  const vistas = new Map<string, number>();
  const itens: ItemComCentavos[] = [];
  aviso.cartItems.forEach((bruto, posicao) => {
    const item = objeto(bruto);
    if (!item) return;
    const preco = centavos(item.productPriceInCents);
    const quantidade = centavos(item.productQuantity);
    if (preco === null || quantidade === null || quantidade === 0) return;

    const produto = texto(item.productId);
    const variante = texto(item.variantId);
    const base = produto ? (variante ? `${produto}:${variante}` : produto) : `pos-${posicao}`;
    const repeticoes = vistas.get(base) ?? 0;
    vistas.set(base, repeticoes + 1);

    itens.push({
      itemKey: repeticoes === 0 ? base : `${base}#${repeticoes + 1}`,
      productRef: produto,
      title: texto(item.productName) ?? "Produto",
      quantity: quantidade,
      unitValue: preco / 100,
      centavosUnitario: preco,
    });
  });
  return itens;
}

/** Desconto total da compra em centavos (cupom + forma de pagamento + automático). */
function descontoDoAviso(aviso: Record<string, unknown>): number {
  return (
    centavos(objeto(aviso.discounts)?.totalInCents) ??
    centavos(objeto(aviso.coupon)?.discountInCents) ??
    0
  );
}

/**
 * Pedido interno a partir de um aviso. `orderedAt` vem de fora: o aviso não
 * traz a data da compra, então quem chama usa o primeiro aviso recebido da
 * transação (assim a data não muda a cada atualização de status).
 *
 * Devolve null quando o aviso não dá para virar pedido: sem transactionId,
 * sem status ou sem itens com preço (sem itens não há valor de venda).
 */
export function mapBestfyAviso(aviso: Record<string, unknown>, orderedAt: Date): CheckoutOrder | null {
  const transactionId = texto(aviso.transactionId);
  const status = statusDoAviso(aviso);
  const itens = itensDoAviso(aviso);
  if (!transactionId || !status || itens.length === 0) return null;

  const produtosCentavos = itens.reduce((soma, item) => soma + item.centavosUnitario * item.quantity, 0);
  const descontoCentavos = Math.min(descontoDoAviso(aviso), produtosCentavos);

  return {
    externalId: `${PREFIXO_PEDIDO_BESTFY}${transactionId}`,
    status: statusDaBestfy(status),
    valueProducts: produtosCentavos / 100,
    valueDiscount: descontoCentavos / 100,
    valueTotal: (produtosCentavos - descontoCentavos) / 100,
    couponId: null,
    couponCode: cupomDoAviso(aviso),
    orderedAt,
    rawItems: aviso.cartItems as object,
    items: itens.map((item) => ({
      itemKey: item.itemKey,
      productRef: item.productRef,
      title: item.title,
      quantity: item.quantity,
      unitValue: item.unitValue,
    })),
  };
}
