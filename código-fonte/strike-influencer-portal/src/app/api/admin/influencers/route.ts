import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { registrarAcao } from "@/lib/admin/auditLog";
import { prisma } from "@/lib/prisma";
import { getCheckoutProvider } from "@/lib/checkout/provider";
import { couponRecord } from "@/lib/checkout/coupons";
import { backfillOrders } from "@/lib/checkout/backfillOrders";
import { emailSchema } from "@/lib/auth/emailSchema";
import { hashPassword } from "@/lib/auth/password";
import { vincularCandidato } from "@/lib/prospects/service";
import {
  DemoCouponSchema,
  DemoInitialPasswordSchema,
  demoCouponData,
  isDemoMode,
} from "@/lib/demo/demoMode";

const BaseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: emailSchema(),
});

/** Fluxo real: o cupom é um promocode existente na Yampi. */
const CreateInfluencerSchema = BaseSchema.extend({
  yampiPromoId: z.string().trim().min(1).max(40),
});

/** Modo demonstração: cupom digitado à mão e senha inicial. */
const CreateDemoInfluencerSchema = BaseSchema.extend(DemoCouponSchema.shape).extend({
  initialPassword: DemoInitialPasswordSchema,
});

function redirectWithError(request: NextRequest, error: string, prospectId?: string) {
  const candidato = prospectId ? `&prospectId=${encodeURIComponent(prospectId)}` : "";
  return redirecionar(`/admin/influencers/new?error=${error}${candidato}`);
}

export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const fields = Object.fromEntries(formData);
  // Vindo da prospecção ("Cadastrar como influenciador"): o candidato é ligado ao cadastro novo.
  const prospectId =
    typeof fields.prospectId === "string" && fields.prospectId.trim() !== ""
      ? fields.prospectId.trim().slice(0, 40)
      : undefined;
  const voltarComErro = (error: string) => redirectWithError(request, error, prospectId);

  if (isDemoMode()) {
    const parsed = CreateDemoInfluencerSchema.safeParse(fields);
    if (!parsed.success) return voltarComErro("invalid");

    const { name, email, initialPassword, ...couponInput } = parsed.data;
    const coupon = demoCouponData(couponInput);

    const [existingEmail, existingCoupon] = await Promise.all([
      prisma.influencer.findUnique({ where: { email } }),
      prisma.coupon.findFirst({
        where: { OR: [{ yampiPromoId: coupon.yampiPromoId }, { code: coupon.code }] },
      }),
    ]);
    if (existingEmail) return voltarComErro("email_taken");
    if (existingCoupon) return voltarComErro("coupon_taken");

    const criado = await prisma.influencer.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(initialPassword),
        coupon: { create: coupon },
      },
    });
    await registrarAcao(acesso.sessao, "influenciador.criado", name, `cupom ${coupon.code}`);
    await vincularCandidato(prospectId, criado.id, acesso.sessao);

    return redirecionar("/admin?ok=influenciador-criado");
  }

  const parsed = CreateInfluencerSchema.safeParse(fields);
  if (!parsed.success) return voltarComErro("invalid");

  const { name, email, yampiPromoId } = parsed.data;

  const [existingEmail, existingCoupon] = await Promise.all([
    prisma.influencer.findUnique({ where: { email } }),
    prisma.coupon.findUnique({ where: { yampiPromoId } }),
  ]);
  if (existingEmail) return voltarComErro("email_taken");
  if (existingCoupon) return voltarComErro("coupon_taken");

  const promocode = await getCheckoutProvider().getCoupon(yampiPromoId);

  const criado = await prisma.influencer.create({
    data: {
      name,
      email,
      coupon: { create: couponRecord(promocode) },
    },
  });

  // Puxa pedidos feitos com esse cupom antes do vínculo: o webhook só pega os
  // pedidos daqui em diante.
  await backfillOrders();
  await registrarAcao(acesso.sessao, "influenciador.criado", name, `cupom ${promocode.code}`);
  await vincularCandidato(prospectId, criado.id, acesso.sessao);

  return redirecionar("/admin?ok=influenciador-criado");
}
