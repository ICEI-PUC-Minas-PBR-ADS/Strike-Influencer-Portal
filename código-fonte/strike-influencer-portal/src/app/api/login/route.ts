import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { emailSchema } from "@/lib/auth/emailSchema";
import { issueAndSendMagicLink } from "@/lib/auth/magicLink";
import { tentarEnviarLink } from "@/lib/auth/tentarEnviarLink";
import { verifyPassword } from "@/lib/auth/password";
import { createInfluencerSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/demo/demoMode";
import { consumirTentativas, ipDoCliente, limparTentativas, LIMITE_LOGIN_INFLUENCIADOR } from "@/lib/auth/rateLimit";

const RequestLoginSchema = z.object({
  email: emailSchema(),
  password: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const parsed = RequestLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password") || undefined,
  });

  // Always redirect to the same "check your email" page regardless of outcome,
  // so this endpoint doesn't reveal which emails are registered.
  const sentUrl = new URL("/login?sent=1", request.url);

  if (!parsed.success) {
    return NextResponse.redirect(sentUrl, 303);
  }

  const chaves = [
    `login-influenciador:${ipDoCliente(request)}`,
    `login-influenciador:${parsed.data.email}`,
  ];
  const permitido = await consumirTentativas(chaves, LIMITE_LOGIN_INFLUENCIADOR);
  if (!permitido) {
    return NextResponse.redirect(new URL("/login?error=bloqueado", request.url), 303);
  }

  const influencer = await prisma.influencer.findUnique({
    where: { email: parsed.data.email },
  });

  if (parsed.data.password) {
    const valid =
      influencer?.status === "ACTIVE" &&
      influencer.passwordHash !== null &&
      (await verifyPassword(parsed.data.password, influencer.passwordHash));

    if (!valid) {
      return NextResponse.redirect(new URL("/login?error=invalid", request.url), 303);
    }

    await limparTentativas(chaves);
    await createInfluencerSession(influencer);
    return NextResponse.redirect(new URL("/dashboard", request.url), 303);
  }

  // No modo demonstração não há e-mail configurado: o acesso é só por senha.
  if (isDemoMode()) {
    return NextResponse.redirect(new URL("/login?error=password_required", request.url), 303);
  }

  if (influencer && influencer.status === "ACTIVE") {
    const envio = await tentarEnviarLink(() => issueAndSendMagicLink(influencer));
    if (envio === "falhou") {
      // Mensagem amigável em vez de erro 500. Só aparece para e-mail
      // cadastrado (para os outros nada é enviado); é o preço de avisar a
      // pessoa, aceito porque só acontece durante uma falha do provedor.
      return NextResponse.redirect(new URL("/login?error=envio", request.url), 303);
    }
  }

  return NextResponse.redirect(sentUrl, 303);
}
