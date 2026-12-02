import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";
import { PROSPECT_STAGE_LABELS, type ProspectStageValue } from "@/lib/prospects/prospects";
import { ProspectFormSchema, prospectData } from "@/lib/prospects/schema";
import { conferirCandidato } from "@/lib/prospects/service";

/**
 * Gestor ou dono atualiza um candidato. Mudança de etapa reinicia a contagem
 * de "dias na etapa" e vai para o histórico de ações com a etapa de antes e a
 * de depois.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const voltar = (erro: string) =>
    redirecionar(`/admin/prospects/${id}?error=${erro}`);

  const atual = await prisma.prospect.findUnique({ where: { id }, select: { stage: true } });
  if (!atual) return redirecionar("/admin/prospects");

  const parsed = ProspectFormSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return voltar("invalid");
  const erro = await conferirCandidato(parsed.data, id);
  if (erro) return voltar(erro);

  const data = prospectData(parsed.data);
  const mudouEtapa = data.stage !== atual.stage;
  await prisma.prospect.update({
    where: { id },
    data: { ...data, ...(mudouEtapa ? { stageChangedAt: new Date() } : {}) },
  });

  await registrarAcao(acesso.sessao, "prospect.editado", data.name, `@${data.handle}`);
  if (mudouEtapa) {
    await registrarAcao(
      acesso.sessao,
      "prospect.etapa_alterada",
      data.name,
      `${PROSPECT_STAGE_LABELS[atual.stage as ProspectStageValue]} → ${PROSPECT_STAGE_LABELS[data.stage]}`,
    );
  }

  return redirecionar(comAviso("/admin/prospects", "candidato-salvo"));
}
