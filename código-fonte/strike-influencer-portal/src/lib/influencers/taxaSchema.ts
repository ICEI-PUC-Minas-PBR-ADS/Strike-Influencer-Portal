import { z } from "zod";
import { percentualParaPontosBase } from "@/lib/influencers/commission";

/**
 * Formulário de taxa de comissão de um influenciador: percentual de 0 a 100,
 * com até duas casas ("7,5" ou "7.5"). Sai em pontos-base (7,5% = 750).
 */
export const TaxaDeComissaoSchema = z.object({
  taxa: z
    .string()
    .max(10)
    .transform((texto, ctx) => {
      const pontos = percentualParaPontosBase(texto);
      if (pontos === null) {
        ctx.addIssue({ code: "custom", message: "Taxa inválida" });
        return z.NEVER;
      }
      return pontos;
    }),
});
