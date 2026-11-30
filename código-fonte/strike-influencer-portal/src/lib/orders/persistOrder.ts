import { prisma } from "@/lib/prisma";
import type { CheckoutOrder } from "@/lib/checkout/types";
import { calcularMarcaDeEstorno, normalizarStatus } from "@/lib/orders/orderStatus";

/**
 * Grava um pedido já normalizado (AR-04: persistência separada do mapper).
 * Serve ao webhook e ao backfill, qualquer que seja o checkout de origem.
 */
export async function persistOrder(order: CheckoutOrder) {
  const coupon = order.couponId
    ? await prisma.coupon.findUnique({ where: { yampiPromoId: order.couponId } })
    : null;

  // Status sempre em minúsculas, para o filtro notIn do banco bater com a
  // lista de orders/orderStatus.ts.
  const status = normalizarStatus(order.status);

  // Estorno após pagamento: compara com o status já gravado para saber se o
  // pedido acabou de deixar de contar como venda (ver calcularMarcaDeEstorno).
  const anterior = await prisma.order.findUnique({
    where: { yampiOrderId: order.externalId },
    select: { status: true, reversedAt: true },
  });
  const reversedAt = calcularMarcaDeEstorno(
    anterior?.status ?? null,
    status,
    anterior?.reversedAt ?? null,
    new Date(),
  );

  await prisma.order.upsert({
    where: { yampiOrderId: order.externalId },
    create: {
      yampiOrderId: order.externalId,
      couponId: coupon?.id ?? null,
      status,
      valueTotal: order.valueTotal,
      valueDiscount: order.valueDiscount,
      valueProducts: order.valueProducts,
      orderedAt: order.orderedAt,
      rawItems: order.rawItems,
    },
    update: {
      // Só (re)vincula, nunca desvincula: um pedido já creditado a um cupom
      // mantém o crédito quando o promocode_id deixa de resolver — é o que
      // acontece com pedidos antigos depois que o admin troca o cupom do
      // influenciador por um código novo (e protege contra um null transitório
      // da Yampi apagar receita dos totais).
      ...(coupon ? { couponId: coupon.id } : {}),
      status,
      reversedAt,
      valueTotal: order.valueTotal,
      valueDiscount: order.valueDiscount,
      valueProducts: order.valueProducts,
      orderedAt: order.orderedAt,
      rawItems: order.rawItems,
    },
  });

  // FT-01a: grava os itens normalizados. Idempotente (upsert por
  // orderId+itemKey) e nunca derruba a gravação do pedido: erro de banco
  // vira log.
  if (order.items.length === 0) return;
  try {
    const pedido = await prisma.order.findUniqueOrThrow({
      where: { yampiOrderId: order.externalId },
      select: { id: true },
    });
    for (const item of order.items) {
      await prisma.orderItem.upsert({
        where: { orderId_itemKey: { orderId: pedido.id, itemKey: item.itemKey } },
        create: {
          orderId: pedido.id,
          itemKey: item.itemKey,
          productRef: item.productRef,
          title: item.title,
          quantity: item.quantity,
          unitValue: item.unitValue,
        },
        update: {
          productRef: item.productRef,
          title: item.title,
          quantity: item.quantity,
          unitValue: item.unitValue,
        },
      });
    }
  } catch (erro) {
    console.error(`Falha ao gravar itens do pedido ${order.externalId}:`, erro);
  }
}
