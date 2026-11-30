import { prisma } from "@/lib/prisma";
import { getCheckoutProvider } from "@/lib/checkout/provider";
import type { CheckoutCoupon } from "@/lib/checkout/types";

/** Dados do cupom para gravar em `Coupon` a partir do que o checkout devolveu. */
export function couponRecord(coupon: CheckoutCoupon) {
  return {
    yampiPromoId: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    active: coupon.active,
  };
}

/** Cupons ativos do checkout ainda sem influenciador — para o seletor de "novo influenciador". */
export async function listUnmappedActiveCoupons(): Promise<CheckoutCoupon[]> {
  const [coupons, mapped] = await Promise.all([
    getCheckoutProvider().listCoupons(),
    prisma.coupon.findMany({ select: { yampiPromoId: true } }),
  ]);
  const mappedIds = new Set(mapped.map((c) => c.yampiPromoId));
  return coupons.filter((c) => c.active && !mappedIds.has(c.id));
}

/**
 * Cupons ativos para os quais um influenciador existente pode ser trocado:
 * tudo que está livre, mais o cupom atual dele, para aparecer selecionado.
 * O atual entra mesmo se o checkout o desativou — senão o seletor cairia em
 * silêncio no código de outra pessoa.
 */
export async function listAssignableCoupons(influencerId: string): Promise<CheckoutCoupon[]> {
  const [coupons, mapped] = await Promise.all([
    getCheckoutProvider().listCoupons(),
    prisma.coupon.findMany({ select: { yampiPromoId: true, influencerId: true } }),
  ]);
  const ownId = mapped.find((c) => c.influencerId === influencerId)?.yampiPromoId;
  const takenIds = new Set(mapped.filter((c) => c.influencerId !== influencerId).map((c) => c.yampiPromoId));
  return coupons.filter((c) => (c.active || c.id === ownId) && !takenIds.has(c.id));
}
