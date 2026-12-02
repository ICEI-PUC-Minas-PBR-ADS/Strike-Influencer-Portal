import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { EmailAdminSchema, NomeAdminSchema } from "@/lib/auth/adminUsers";

const PerfilSchema = z.object({ name: NomeAdminSchema, email: EmailAdminSchema });

function voltar(request: NextRequest, msg: string) {
  return redirecionar(`/admin/users/profile?msg=${msg}`);
}

/** O próprio admin troca nome e e-mail. Qualquer nível. */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request, "VIEWER");
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const parsed = PerfilSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return voltar(request, "invalid");
  const { name, email } = parsed.data;

  const outro = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
  if (outro && outro.id !== acesso.sessao.adminId) return voltar(request, "email_taken");

  await prisma.adminUser.update({ where: { id: acesso.sessao.adminId }, data: { name, email } });
  await registrarAcao({ ...acesso.sessao, name }, "perfil.editado", name, email);

  return voltar(request, "perfil");
}
