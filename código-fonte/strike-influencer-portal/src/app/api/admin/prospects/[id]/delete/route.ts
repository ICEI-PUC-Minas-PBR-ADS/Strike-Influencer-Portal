import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";

/** Gestor ou dono exclui um candidato (ex.: descartado sem motivo para manter os dados). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const prospect = await prisma.prospect.findUnique({ where: { id }, select: { name: true, handle: true } });
  await prisma.prospect.deleteMany({ where: { id } });
  if (prospect) await registrarAcao(acesso.sessao, "prospect.excluido", prospect.name, `@${prospect.handle}`);

  return redirecionar(comAviso("/admin/prospects", "candidato-excluido"));
}
