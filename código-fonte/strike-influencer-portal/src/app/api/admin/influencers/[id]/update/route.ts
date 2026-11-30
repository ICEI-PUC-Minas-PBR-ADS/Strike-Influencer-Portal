import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { registrarAcao } from "@/lib/admin/auditLog";
import { prisma } from "@/lib/prisma";
import { getCheckoutProvider } from "@/lib/checkout/provider";
import { couponRecord } from "@/lib/checkout/coupons";
import { backfillOrders } from "@/lib/checkout/backfillOrders";
import { emailSchema } from "@/lib/auth/emailSchema";

const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);

const UpdateInfluencerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: emailSchema(),
  phone: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  cpf: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  shirtSize: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressStreet: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressNumber: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressComplement: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressNeighborhood: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressCity: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressState: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  addressZip: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  desiredCouponCode: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  yampiPromoId: z.preprocess(emptyToUndefined, z.string().trim().optional()),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const formData = await request.formData();
  const parsed = UpdateInfluencerSchema.safeParse(Object.fromEntries(formData));

  const editUrl = (suffix: string) => new URL(`/admin/influencers/${id}/edit${suffix}`, request.url);

  if (!parsed.success) {
    return NextResponse.redirect(editUrl("?error=invalid"), 303);
  }

  const { name, email, yampiPromoId, ...details } = parsed.data;

  const influencer = await prisma.influencer.findUnique({ where: { id }, include: { coupon: true } });
  if (!influencer) {
    return NextResponse.redirect(new URL("/admin?ok=influenciador-salvo", request.url), 303);
  }

  const existingEmail = await prisma.influencer.findUnique({ where: { email } });
  if (existingEmail && existingEmail.id !== id) {
    return NextResponse.redirect(editUrl("?error=email_taken"), 303);
  }

  // The coupon code isn't free text — it has to be a promocode that exists in
  // Yampi, or the webhook would never match orders to it and the nightly
  // sync-coupons pass would overwrite whatever was typed. So "changing the
  // coupon" means repointing this influencer at a different Yampi promocode.
  const couponChanged = Boolean(yampiPromoId) && yampiPromoId !== influencer.coupon?.yampiPromoId;

  if (couponChanged) {
    const takenBy = await prisma.coupon.findUnique({ where: { yampiPromoId: yampiPromoId! } });
    if (takenBy && takenBy.influencerId !== id) {
      return NextResponse.redirect(editUrl("?error=coupon_taken"), 303);
    }
  }

  const promocode = couponChanged ? await getCheckoutProvider().getCoupon(yampiPromoId!) : null;

  await prisma.influencer.update({
    where: { id },
    data: {
      name,
      email,
      ...details,
      ...(promocode
        ? {
            coupon: {
              upsert: {
                create: couponRecord(promocode),
                // Reapontar a linha existente (em vez de apagar + criar) mantém
                // os pedidos já creditados a este influenciador — ver a nota
                // "só (re)vincula" em orders/persistOrder.ts.
                update: couponRecord(promocode),
              },
            },
          }
        : {}),
    },
  });

  // Pull in any orders already placed on the newly linked coupon.
  if (couponChanged) {
    await backfillOrders();
  }
  await registrarAcao(acesso.sessao, "influenciador.editado", id, couponChanged ? "cupom trocado" : null);

  return NextResponse.redirect(new URL("/admin?ok=influenciador-salvo", request.url), 303);
}
