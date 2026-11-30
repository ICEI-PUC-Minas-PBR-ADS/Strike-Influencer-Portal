import { prisma } from "@/lib/prisma";
import { getCheckoutProvider } from "@/lib/checkout/provider";

/**
 * Reconciliação: atualiza código, desconto e situação dos cupons já conhecidos
 * a partir do checkout. NÃO cria cupom novo — um admin precisa mapear o cupom
 * a um influenciador explicitamente (painel), porque cupom sem esse vínculo
 * não significa nada. Em modo demonstração a lista vem vazia e nada muda.
 */
export async function syncCoupons(): Promise<{ updated: number; skipped: number; provider: string }> {
  const checkout = getCheckoutProvider();
  const coupons = await checkout.listCoupons();
  let updated = 0;
  let skipped = 0;

  for (const coupon of coupons) {
    const result = await prisma.coupon.updateMany({
      where: { yampiPromoId: coupon.id },
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        active: coupon.active,
      },
    });
    if (result.count > 0) updated += 1;
    else skipped += 1;
  }

  return { updated, skipped, provider: checkout.kind };
}
