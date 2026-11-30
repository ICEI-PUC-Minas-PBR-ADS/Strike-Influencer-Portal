import type { CheckoutCoupon, CheckoutOrder } from "@/lib/checkout/types";
import type { YampiPromocode } from "@/lib/yampi/client";
import { extractYampiItems } from "@/lib/yampi/extractItems";
import { parseYampiDate } from "@/lib/yampi/parseYampiDate";

/**
 * Pedido como a Yampi o envia — forma confirmada contra pedidos reais via
 * GET /v2/{alias}/orders e GET /v2/{alias}/orders/{id}: o `resource` do
 * webhook e o objeto da listagem têm o mesmo formato. Não existe `paid_at`
 * (apesar do que a documentação sugeria); `created_at` é a data confiável
 * do pedido. `value_products` é só o valor dos produtos (sem frete/imposto),
 * a base da comissão.
 */
export interface YampiOrderData {
  id: number;
  status: { data?: { alias?: string } } | string;
  value_total: number;
  value_discount?: number | null;
  value_products: number;
  promocode_id: number | null;
  created_at: { date: string; timezone?: string };
  /** Itens do pedido quando o payload traz (FT-01a); forma tolerada pelo extrator. */
  items?: unknown;
}

/** Mapper puro (AR-04): payload da Yampi → pedido interno. Sem Prisma, testável com fixtures. */
export function mapYampiOrder(order: YampiOrderData): CheckoutOrder {
  const status =
    typeof order.status === "string" ? order.status : (order.status?.data?.alias ?? "unknown");
  return {
    externalId: String(order.id),
    status,
    valueTotal: order.value_total,
    valueDiscount: order.value_discount ?? 0,
    valueProducts: order.value_products,
    couponId: order.promocode_id == null ? null : String(order.promocode_id),
    orderedAt: parseYampiDate(order.created_at),
    rawItems: (order.items as object | undefined) ?? {},
    items: extractYampiItems(order),
  };
}

/** Mapper puro: promocode da Yampi → cupom interno. */
export function mapYampiCoupon(promo: YampiPromocode): CheckoutCoupon {
  return {
    id: String(promo.id),
    code: promo.code,
    discountType: promo.discount_type,
    discountValue: promo.value,
    active: promo.active,
  };
}
