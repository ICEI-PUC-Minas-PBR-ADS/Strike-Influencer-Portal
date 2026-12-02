import { z } from "zod";

/**
 * Formulário do cupom da Bestfy na aprovação: o código igual ao criado na
 * Bestfy (letras, números, hífen e sublinhado; acento é aceito), o tipo e o
 * valor do desconto. O código é gravado em maiúsculas; a comparação com os
 * avisos da Bestfy ignora maiúsculas e acentos.
 */
export const CupomBestfySchema = z.object({
  couponCode: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Za-z0-9À-ÿ_-]+$/, "Só letras, números, hífen e sublinhado")
    .transform((codigo) => codigo.toUpperCase()),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.coerce.number().positive().max(100_000),
});
