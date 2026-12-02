import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createAdminSession } from "@/lib/auth/session";
import { registrarAcao } from "@/lib/admin/auditLog";
import { SenhaAdminSchema } from "@/lib/auth/adminUsers";

function voltar(request: NextRequest, msg: string) {
  return redirecionar(`/admin/users/profile?msg=${msg}`);
}

/**
 * O próprio admin troca a senha, confirmando a atual. A versão da sessão sobe,
 * o que derruba as outras sessões abertas; esta é reemitida na hora.
 */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request, "VIEWER");
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const atual = String(formData.get("current") ?? "");
  const nova = SenhaAdminSchema.safeParse(formData.get("password") ?? "");
  if (!nova.success) return voltar(request, "invalid");

  const admin = await prisma.adminUser.findUnique({
    where: { id: acesso.sessao.adminId },
    select: { passwordHash: true },
  });
  if (!admin || !(await verifyPassword(atual, admin.passwordHash))) return voltar(request, "senha_atual");

  const atualizado = await prisma.adminUser.update({
    where: { id: acesso.sessao.adminId },
    data: { passwordHash: await hashPassword(nova.data), sessionVersion: { increment: 1 } },
    select: { id: true, sessionVersion: true },
  });
  await createAdminSession(atualizado);
  await registrarAcao(acesso.sessao, "perfil.senha_trocada");

  return voltar(request, "senha");
}
