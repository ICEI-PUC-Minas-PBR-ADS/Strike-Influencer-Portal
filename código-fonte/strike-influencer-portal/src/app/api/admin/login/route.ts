import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { createAdminSession } from "@/lib/auth/session";
import { autenticarAdmin, EmailAdminSchema } from "@/lib/auth/adminUsers";
import {
  consumirTentativas,
  ipDoCliente,
  limparTentativas,
  LIMITE_LOGIN_ADMIN,
} from "@/lib/auth/rateLimit";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const emailLido = EmailAdminSchema.safeParse(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const email = emailLido.success ? emailLido.data : "";

  // Conta a tentativa antes de conferir a senha: dentro da janela bloqueada,
  // nem a senha certa entra. Por IP e por e-mail.
  const chaves = [`login-admin:${ipDoCliente(request)}`, `login-admin-email:${email}`];
  const permitido = await consumirTentativas(chaves, LIMITE_LOGIN_ADMIN);
  if (!permitido) {
    return redirecionar("/admin/login?error=bloqueado");
  }

  const admin = email && password ? await autenticarAdmin(email, password) : null;
  if (!admin) {
    return redirecionar("/admin/login?error=1");
  }

  await limparTentativas(chaves);
  await createAdminSession(admin);
  // A equipe entra pelo Panorama (visão rápida do mês e do que precisa de ação).
  return redirecionar("/admin/panorama");
}
