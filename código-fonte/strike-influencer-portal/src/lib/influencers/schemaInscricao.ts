import { z } from "zod";
import { emailSchema } from "@/lib/auth/emailSchema";
import { cpfValido, formatarCpf } from "@/lib/shared/cpf";

const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);

/**
 * Campos do formulário público de inscrição (/inscricao). E-mail normalizado
 * (minúsculas, sem espaços), CPF conferido pelos dígitos verificadores e
 * gravado como 000.000.000-00, todo campo livre com tamanho máximo. O aceite
 * da política de privacidade é conferido na rota, antes deste schema.
 */
export const InscricaoSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: emailSchema(),
  phone: z.string().trim().min(1).max(30),
  cpf: z.string().trim().max(20).refine(cpfValido).transform(formatarCpf),
  shirtSize: z.string().trim().min(1).max(10),
  addressStreet: z.string().trim().min(1).max(160),
  addressNumber: z.string().trim().min(1).max(20),
  addressComplement: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  addressNeighborhood: z.string().trim().min(1).max(80),
  addressCity: z.string().trim().min(1).max(80),
  addressState: z.string().trim().min(1).max(2),
  addressZip: z.string().trim().min(1).max(12),
  desiredCouponCode: z.string().trim().min(1).max(30),
});
