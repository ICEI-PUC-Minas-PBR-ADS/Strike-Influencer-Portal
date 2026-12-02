import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";
import { getCurrentMonthKeyBrazil } from "@/lib/dates/dateRanges";
import { describeTargets } from "@/lib/goals/goals";
import { GoalFormSchema } from "@/lib/goals/schema";

/**
 * Gestor ou dono define a meta mensal PADRÃO. Vale a partir do mês atual: os
 * meses anteriores continuam com a meta que tinham (vigência por mês).
 */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  const parsed = GoalFormSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return redirecionar("/admin/goals?error=invalid");

  const month = getCurrentMonthKeyBrazil();
  const data = {
    revenueTarget: parsed.data.revenueTarget ?? null,
    contentTarget: parsed.data.contentTarget ?? null,
  };
  await prisma.goalDefault.upsert({ where: { month }, create: { month, ...data }, update: data });
  await registrarAcao(
    acesso.sessao,
    "meta.padrao_alterada",
    "Meta padrão",
    describeTargets({ revenue: data.revenueTarget, content: data.contentTarget }, month),
  );

  return redirecionar(comAviso("/admin/goals", "meta-padrao-salva"));
}
