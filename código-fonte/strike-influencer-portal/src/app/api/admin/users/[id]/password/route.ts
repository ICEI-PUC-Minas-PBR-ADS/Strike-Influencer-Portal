import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { registrarAcao } from "@/lib/admin/auditLog";
import { SenhaAdminSchema } from "@/lib/auth/adminUsers";

function voltar(request: NextRequest, msg: string) {
  return redirecionar(`/admin/users/admins?msg=${msg}`);
}

/** Redefine a senha de outro administrador e encerra as sessões dele. Só o dono. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request, "OWNER");
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  if (id === acesso.sessao.adminId) return voltar(request, "proprio");

  const formData = await request.formData();
  const senha = SenhaAdminSchema.safeParse(formData.get("password") ?? "");
  if (!senha.success) return voltar(request, "invalid");

  const admin = await prisma.adminUser.findUnique({ where: { id }, select: { name: true, email: true } });
  if (!admin) return voltar(request, "invalid");

  await prisma.adminUser.update({
    where: { id },
    data: { passwordHash: await hashPassword(senha.data), sessionVersion: { increment: 1 } },
  });
  await registrarAcao(acesso.sessao, "admin.senha_redefinida", admin.name, admin.email);

  return voltar(request, "senha");
}
