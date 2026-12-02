import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { registrarAcao } from "@/lib/admin/auditLog";
import { rotuloDoNivel } from "@/lib/auth/adminRoles";
import { EmailAdminSchema, NivelAdminSchema, NomeAdminSchema, SenhaAdminSchema } from "@/lib/auth/adminUsers";

const NovoAdminSchema = z.object({
  name: NomeAdminSchema,
  email: EmailAdminSchema,
  role: NivelAdminSchema,
  password: SenhaAdminSchema,
});

function voltar(request: NextRequest, msg: string) {
  return redirecionar(`/admin/users/admins?msg=${msg}`);
}

/** Cria um administrador. Só o dono. */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request, "OWNER");
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const parsed = NovoAdminSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return voltar(request, "invalid");
  const { name, email, role, password } = parsed.data;

  const existente = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
  if (existente) return voltar(request, "email_taken");

  await prisma.adminUser.create({
    data: { name, email, role, passwordHash: await hashPassword(password) },
  });
  await registrarAcao(acesso.sessao, "admin.criado", name, `${email}, nível ${rotuloDoNivel(role)}`);

  return voltar(request, "criado");
}
