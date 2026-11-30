import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { InscricaoSchema } from "@/lib/influencers/schemaInscricao";
import { VERSAO_POLITICA_PRIVACIDADE } from "@/lib/shared/privacidade";
import { consumirTentativa, ipDoCliente, LIMITE_INSCRICAO } from "@/lib/auth/rateLimit";

export async function POST(request: NextRequest) {
  const { permitido } = await consumirTentativa(`inscricao:${ipDoCliente(request)}`, LIMITE_INSCRICAO);
  if (!permitido) {
    return NextResponse.redirect(new URL("/inscricao?error=bloqueado", request.url), 303);
  }

  const formData = await request.formData();
  const parsed = InscricaoSchema.safeParse(Object.fromEntries(formData));

  // LGPD: sem o aceite da política nada é gravado. A caixa de seleção só é
  // enviada pelo navegador quando marcada (valor "on").
  if (formData.get("aceitePrivacidade") !== "on") {
    return NextResponse.redirect(new URL("/inscricao?error=consentimento", request.url), 303);
  }

  if (!parsed.success) {
    // CPF tem mensagem própria; o resto cai na genérica.
    const cpfInvalido = parsed.error.issues.some((issue) => issue.path[0] === "cpf");
    return NextResponse.redirect(
      new URL(`/inscricao?error=${cpfInvalido ? "cpf" : "invalid"}`, request.url),
      303,
    );
  }

  const { name, email, ...details } = parsed.data;

  // Mesma resposta para e-mail novo e e-mail já cadastrado: a tela pública
  // não revela quem tem cadastro. O cadastro existente não é alterado.
  const enviado = new URL("/inscricao?enviado=1", request.url);

  const existing = await prisma.influencer.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.redirect(enviado, 303);
  }

  await prisma.influencer.create({
    data: {
      name,
      email,
      status: "PENDING",
      ...details,
      privacyConsentAt: new Date(),
      privacyPolicyVersion: VERSAO_POLITICA_PRIVACIDADE,
    },
  });

  return NextResponse.redirect(enviado, 303);
}
