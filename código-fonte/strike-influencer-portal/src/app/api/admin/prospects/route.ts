import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";
import { PROSPECT_STAGE_LABELS } from "@/lib/prospects/prospects";
import { ProspectFormSchema, prospectData } from "@/lib/prospects/schema";
import { conferirCandidato } from "@/lib/prospects/service";

/** Gestor ou dono cadastra um candidato na prospecção. */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const voltar = (erro: string) =>
    redirecionar(`/admin/prospects/new?error=${erro}`);

  const parsed = ProspectFormSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return voltar("invalid");
  const erro = await conferirCandidato(parsed.data);
  if (erro) return voltar(erro);

  const data = prospectData(parsed.data);
  await prisma.prospect.create({ data });
  await registrarAcao(
    acesso.sessao,
    "prospect.criado",
    data.name,
    `@${data.handle} · ${PROSPECT_STAGE_LABELS[data.stage]}`,
  );

  return redirecionar(comAviso("/admin/prospects", "candidato-criado"));
}
