import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { prisma } from "@/lib/prisma";
import { InscricaoSchema } from "@/lib/influencers/schemaInscricao";
import { HANDLE_PATTERN, normalizeHandle, ORIGEM_INSCRICAO } from "@/lib/prospects/prospects";
import { VERSAO_POLITICA_PRIVACIDADE } from "@/lib/shared/privacidade";
import { consumirTentativa, ipDoCliente, LIMITE_INSCRICAO } from "@/lib/auth/rateLimit";

export async function POST(request: NextRequest) {
  const { permitido } = await consumirTentativa(`inscricao:${ipDoCliente(request)}`, LIMITE_INSCRICAO);
  if (!permitido) {
    return redirecionar("/inscricao?error=bloqueado");
  }

  const formData = await request.formData();
  const parsed = InscricaoSchema.safeParse(Object.fromEntries(formData));

  // LGPD: sem o aceite da política nada é gravado. A caixa de seleção só é
  // enviada pelo navegador quando marcada (valor "on").
  if (formData.get("aceitePrivacidade") !== "on") {
    return redirecionar("/inscricao?error=consentimento");
  }

  if (!parsed.success) {
    // CPF tem mensagem própria; o resto cai na genérica.
    const cpfInvalido = parsed.error.issues.some((issue) => issue.path[0] === "cpf");
    return redirecionar(`/inscricao?error=${cpfInvalido ? "cpf" : "invalid"}`);
  }

  // O @ do Instagram liga a inscrição à Prospecção: a pessoa entra como
  // candidato na etapa "Identificado" para a equipe analisar o perfil. Fica fora
  // do InscricaoSchema porque é dado do candidato, não do cadastro do influenciador.
  const instagram = normalizeHandle(String(formData.get("instagram") ?? ""));
  if (!HANDLE_PATTERN.test(instagram)) {
    return redirecionar("/inscricao?error=instagram");
  }

  const { name, email, ...details } = parsed.data;

  // Mesma resposta para e-mail novo e e-mail já cadastrado: a tela pública
  // não revela quem tem cadastro. O cadastro existente não é alterado.
  const enviado = "/inscricao?enviado=1";

  const existing = await prisma.influencer.findUnique({ where: { email } });
  if (existing) {
    return redirecionar(enviado);
  }

  // Se a equipe já tinha esse @ na prospecção (ainda sem influenciador), a
  // inscrição se liga a esse candidato; se não tinha, o candidato é criado.
  // Um candidato já ligado a outro influenciador não é mexido.
  const candidatoExistente = await prisma.prospect.findUnique({
    where: { network_handle: { network: "INSTAGRAM", handle: instagram } },
    select: { id: true, influencerId: true },
  });
  const candidato = candidatoExistente
    ? candidatoExistente.influencerId
      ? undefined
      : { connect: { id: candidatoExistente.id } }
    : {
        create: {
          name,
          handle: instagram,
          network: "INSTAGRAM" as const,
          email,
          phone: details.phone,
          city: details.addressCity,
          state: details.addressState.toUpperCase(),
          source: ORIGEM_INSCRICAO,
          stage: "IDENTIFIED" as const,
        },
      };

  await prisma.influencer.create({
    data: {
      name,
      email,
      status: "PENDING",
      ...details,
      privacyConsentAt: new Date(),
      privacyPolicyVersion: VERSAO_POLITICA_PRIVACIDADE,
      prospect: candidato,
    },
  });

  return redirecionar(enviado);
}
