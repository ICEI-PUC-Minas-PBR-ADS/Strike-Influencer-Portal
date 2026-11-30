import "server-only";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { emailSchema } from "@/lib/auth/emailSchema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { ADMIN_ROLES } from "@/lib/auth/adminRoles";

export const EmailAdminSchema = emailSchema(120);
export const NomeAdminSchema = z.string().trim().min(2).max(80);
export const SenhaAdminSchema = z.string().min(8).max(200);
export const NivelAdminSchema = z.enum(ADMIN_ROLES);

/**
 * Autentica um admin pelo e-mail e senha.
 *
 * Enquanto a tabela estiver vazia, a senha de `ADMIN_PASSWORD` cria o primeiro
 * administrador como dono, com o e-mail informado. Depois disso a variável não
 * é mais consultada: as senhas vivem só no banco.
 */
export async function autenticarAdmin(
  email: string,
  password: string,
): Promise<{ id: string; sessionVersion: number } | null> {
  const admin = await prisma.adminUser.findUnique({ where: { email } });

  if (!admin) {
    const total = await prisma.adminUser.count();
    if (total > 0) return null;
    const semente = process.env.ADMIN_PASSWORD;
    if (!semente || !senhaIgual(password, semente)) return null;
    const criado = await prisma.adminUser.create({
      data: {
        name: "Administrador",
        email,
        passwordHash: await hashPassword(password),
        role: "OWNER",
      },
      select: { id: true, sessionVersion: true },
    });
    return criado;
  }

  if (!admin.active) return null;
  if (!(await verifyPassword(password, admin.passwordHash))) return null;
  return { id: admin.id, sessionVersion: admin.sessionVersion };
}

function senhaIgual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}
