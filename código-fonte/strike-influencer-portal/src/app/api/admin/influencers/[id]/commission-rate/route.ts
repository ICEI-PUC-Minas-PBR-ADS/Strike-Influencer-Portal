import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";
import { getCurrentMonthKeyBrazil } from "@/lib/dates/dateRanges";
import { formatMonthKeyPt } from "@/lib/goals/goals";
import { formatarTaxa } from "@/lib/influencers/commission";
import { TaxaDeComissaoSchema } from "@/lib/influencers/taxaSchema";

/**
 * Gestor ou dono define a taxa de comissão de UM influenciador, a partir do mês
 * atual (mesma vigência das metas). Os meses anteriores mantêm a taxa que
 * tinham, então comissões já pagas não mudam. Quem é só leitura é recusado.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const influencer = await prisma.influencer.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!influencer) return redirecionar("/admin");

  const destino = `/admin/influencers/${id}/edit`;
  const parsed = TaxaDeComissaoSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return redirecionar(`${destino}?error=taxa_invalida`);

  const month = getCurrentMonthKeyBrazil();
  const rateBasisPoints = parsed.data.taxa;
  await prisma.influencerCommissionRate.upsert({
    where: { influencerId_month: { influencerId: id, month } },
    create: { influencerId: id, month, rateBasisPoints },
    update: { rateBasisPoints },
  });
  await registrarAcao(
    acesso.sessao,
    "influenciador.comissao_alterada",
    influencer.name,
    `${formatarTaxa(rateBasisPoints)} a partir de ${formatMonthKeyPt(month)}`,
  );

  return redirecionar(comAviso(destino, "comissao-alterada"));
}
