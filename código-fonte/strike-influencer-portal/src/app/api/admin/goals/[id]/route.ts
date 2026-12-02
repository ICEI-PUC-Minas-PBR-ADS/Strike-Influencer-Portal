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
 * Gestor ou dono ajusta a meta de UM influenciador, a partir do mês atual.
 * Campo vazio = seguir a meta padrão; zero = sem meta para ele.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const influencer = await prisma.influencer.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!influencer) return redirecionar("/admin/goals");

  const parsed = GoalFormSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return redirecionar(`/admin/goals/${id}?error=invalid`);

  const month = getCurrentMonthKeyBrazil();
  const data = {
    revenueTarget: parsed.data.revenueTarget ?? null,
    contentTarget: parsed.data.contentTarget ?? null,
  };
  await prisma.influencerGoal.upsert({
    where: { influencerId_month: { influencerId: id, month } },
    create: { influencerId: id, month, ...data },
    update: data,
  });
  await registrarAcao(
    acesso.sessao,
    "meta.ajustada",
    influencer.name,
    describeTargets({ revenue: data.revenueTarget, content: data.contentTarget }, month, "segue a padrão"),
  );

  return redirecionar(comAviso("/admin/goals", "meta-ajustada"));
}
