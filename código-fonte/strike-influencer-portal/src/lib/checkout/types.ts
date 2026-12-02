import type { ItemNormalizado } from "@/lib/yampi/extractItems";

/** Cupom como o checkout o descreve, já no formato interno. */
export interface CheckoutCoupon {
  /** Id do cupom no checkout (vai para Coupon.yampiPromoId). */
  id: string;
  code: string;
  discountType: string;
  discountValue: string | number;
  active: boolean;
}

/** Pedido normalizado: é o que a persistência grava, venha do webhook ou da listagem. */
export interface CheckoutOrder {
  /** Id do pedido no checkout (vai para Order.yampiOrderId). */
  externalId: string;
  status: string;
  valueTotal: number;
  valueDiscount: number;
  valueProducts: number;
  /** Id do cupom no checkout usado no pedido, ou null. */
  couponId: string | null;
  /**
   * Código do cupom, para checkouts que não mandam o id (Bestfy). Só é usado
   * quando `couponId` é null; a comparação ignora maiúsculas e acentos.
   */
  couponCode?: string | null;
  orderedAt: Date;
  /** Itens como vieram, para auditoria (FT-01a). */
  rawItems: object;
  items: ItemNormalizado[];
}

/**
 * Interface mínima de checkout (AR-04): só o que o app usa hoje — buscar um
 * cupom, listar cupons e listar pedidos. Duas implementações: Yampi e
 * demonstração. Quem precisa de checkout pede `getCheckoutProvider()`.
 */
export interface CheckoutProvider {
  readonly kind: "yampi" | "demo";
  getCoupon(id: string): Promise<CheckoutCoupon>;
  listCoupons(): Promise<CheckoutCoupon[]>;
  /** Pedidos a partir de `since` (inclusive); sem `since`, todos. */
  listOrders(since?: Date): Promise<CheckoutOrder[]>;
}
