import { NextRequest, NextResponse } from "next/server";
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
    return NextResponse.redirect(new URL("/admin/login?error=bloqueado", request.url), 303);
  }

  const admin = email && password ? await autenticarAdmin(email, password) : null;
  if (!admin) {
    return NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);
  }

  await limparTentativas(chaves);
  await createAdminSession(admin);
  return NextResponse.redirect(new URL("/admin", request.url), 303);
}
