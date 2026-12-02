import { z } from "zod";
import { emptyToUndefined } from "@/lib/shared/forms";

/**
 * Formulário de meta (padrão ou ajuste de um influenciador). Campo vazio =
 * sem meta (no padrão) ou "seguir o padrão" (no ajuste); zero no ajuste quer
 * dizer "sem meta para este influenciador".
 */
export const GoalFormSchema = z.object({
  revenueTarget: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(100_000_000).optional()),
  contentTarget: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).max(1000).optional()),
});

export type GoalForm = z.infer<typeof GoalFormSchema>;
