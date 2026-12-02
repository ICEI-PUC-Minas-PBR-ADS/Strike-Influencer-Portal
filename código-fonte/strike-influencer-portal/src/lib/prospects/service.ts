import "server-only";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import type { SessaoAdmin } from "@/lib/auth/dal";
import type { ProspectForm } from "@/lib/prospects/schema";

/**
 * Confere o que o Zod não sabe: o responsável é um administrador ativo que
 * edita, e o perfil (rede + @) ainda não está em outro candidato.
 * Devolve o código de erro do formulário, ou null se está tudo certo.
 */
export async function conferirCandidato(
  form: ProspectForm,
  idAtual?: string,
): Promise<"invalid" | "duplicado" | null> {
  if (form.ownerId) {
    const owner = await prisma.adminUser.findFirst({
      where: { id: form.ownerId, active: true, role: { in: ["MANAGER", "OWNER"] } },
      select: { id: true },
    });
    if (!owner) return "invalid";
  }
  const mesmoPerfil = await prisma.prospect.findUnique({
    where: { network_handle: { network: form.network, handle: form.handle } },
    select: { id: true },
  });
  if (mesmoPerfil && mesmoPerfil.id !== idAtual) return "duplicado";
  return null;
}

/**
 * Liga o candidato ao influenciador recém-cadastrado a partir dele (botão
 * "Cadastrar como influenciador") e o deixa na etapa Fechado. Candidato
 * inexistente ou já ligado a outro influenciador é ignorado: o cadastro do
 * influenciador vale de qualquer jeito.
 */
export async function vincularCandidato(
  prospectId: string | undefined,
  influencerId: string,
  sessao: SessaoAdmin,
): Promise<void> {
  if (!prospectId) return;
  const prospect = await prisma.prospect.findUnique({
    where: { id: prospectId },
    select: { name: true, handle: true, stage: true, influencerId: true },
  });
  if (!prospect || prospect.influencerId) return;
  await prisma.prospect.update({
    where: { id: prospectId },
    data: { influencerId, stage: "CLOSED", ...(prospect.stage !== "CLOSED" ? { stageChangedAt: new Date() } : {}) },
  });
  await registrarAcao(sessao, "prospect.convertido", prospect.name, `@${prospect.handle}`);
}
