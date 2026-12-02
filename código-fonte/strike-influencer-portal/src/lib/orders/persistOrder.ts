import { prisma } from "@/lib/prisma";
import { encontrarCupomPorCodigo } from "@/lib/checkout/codigoCupom";
import type { CheckoutOrder } from "@/lib/checkout/types";
import { calcularMarcaDeEstorno, normalizarStatus } from "@/lib/orders/orderStatus";

/**
 * Cupom do pedido: pelo id do checkout (Yampi) ou, quando o checkout só manda
 * o código (Bestfy), pelo código sem diferenciar maiúsculas e acentos.
 */
async function resolverCupom(order: CheckoutOrder): Promise<{ id: string } | null> {
  if (order.couponId) {
    return prisma.coupon.findUnique({ where: { yampiPromoId: order.couponId }, select: { id: true } });
  }
  if (order.couponCode) {
    const cupons: { id: string; code: string }[] = await prisma.coupon.findMany({
      select: { id: true, code: true },
    });
    return encontrarCupomPorCodigo(cupons, order.couponCode);
  }
  return null;
}

/**
 * Grava um pedido já normalizado (AR-04: persistência separada do mapper).
 * Serve ao webhook e ao backfill, qualquer que seja o checkout de origem.
 *
 * `somenteSeNovo`: grava só se o pedido ainda não existe, sem nunca atualizar
 * um existente (INSERT ... ON CONFLICT DO NOTHING, atômico). A Bestfy manda
 * "autorizado" e "pago" com milissegundos de diferença; com isso o aviso de
 * espera, se for processado depois, não desfaz o pagamento já gravado.
 * Devolve false quando nada foi gravado por esse motivo.
 */
export async function persistOrder(
  order: CheckoutOrder,
  opcoes: { somenteSeNovo?: boolean } = {},
): Promise<boolean> {
  const coupon = await resolverCupom(order);

  // Status sempre em minúsculas, para o filtro notIn do banco bater com a
  // lista de orders/orderStatus.ts.
  const status = normalizarStatus(order.status);

  if (opcoes.somenteSeNovo) {
    const { count } = await prisma.order.createMany({
      data: [
        {
          yampiOrderId: order.externalId,
          couponId: coupon?.id ?? null,
          status,
          valueTotal: order.valueTotal,
          valueDiscount: order.valueDiscount,
          valueProducts: order.valueProducts,
          orderedAt: order.orderedAt,
          rawItems: order.rawItems,
        },
      ],
      skipDuplicates: true,
    });
    if (count === 0) return false;
  } else {
    await gravarOuAtualizar(order, status, coupon);
  }

  await gravarItens(order);
  return true;
}

async function gravarOuAtualizar(order: CheckoutOrder, status: string, coupon: { id: string } | null) {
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
}

/**
 * FT-01a: grava os itens normalizados. Idempotente (upsert por
 * orderId+itemKey) e nunca derruba a gravação do pedido: erro de banco
 * vira log.
 */
async function gravarItens(order: CheckoutOrder) {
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
