import { z } from "zod";
import { isDemoMode } from "@/lib/checkout/provider";

/**
 * Modo demonstração: ativo quando não há checkout real ligado — a decisão mora
 * em um lugar só, `checkout/provider.ts` (AR-04): demo = ausência das
 * credenciais da Yampi.
 *
 * Sem a Yampi não há de onde puxar cupons nem pedidos, então o admin cadastra o
 * cupom à mão e define uma senha inicial para o influenciador entrar sem o
 * link por e-mail. Assim que as credenciais forem cadastradas, tudo volta ao
 * fluxo real sem mexer em código.
 */
export { isDemoMode };

/**
 * "Carregar dados de demonstração" APAGA o banco inteiro. No ambiente de
 * produção (projeto da Strike na Vercel) ele fica bloqueado com
 * BLOQUEAR_SEMEADURA_DEMO=true, mesmo enquanto a Yampi ainda não foi
 * configurada e o sistema está em modo demonstração: assim ninguém apaga, sem
 * querer, administradores, metas e candidatos já cadastrados de verdade.
 */
export function semeaduraDemoPermitida(): boolean {
  return isDemoMode() && process.env.BLOQUEAR_SEMEADURA_DEMO !== "true";
}

/** Prefixo do id de cupom criado à mão, para nunca colidir com um id real da Yampi. */
const DEMO_PROMO_PREFIX = "demo-";

export const DemoCouponSchema = z.object({
  couponCode: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Só letras, números, hífen e sublinhado")
    .transform((code) => code.toUpperCase()),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.coerce.number().positive(),
});

export type DemoCouponInput = z.infer<typeof DemoCouponSchema>;

export const DemoInitialPasswordSchema = z.string().min(8);

/** Dados do cupom para gravar no banco a partir do que o admin digitou. */
export function demoCouponData(input: DemoCouponInput) {
  return {
    yampiPromoId: `${DEMO_PROMO_PREFIX}${input.couponCode}`,
    code: input.couponCode,
    discountType: input.discountType,
    discountValue: input.discountValue,
    active: true,
  };
}
