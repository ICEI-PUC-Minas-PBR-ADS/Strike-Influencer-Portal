import "server-only";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import type { SessaoAdmin } from "@/lib/auth/dal";
import { gerarTokenDeLogin } from "@/lib/auth/tokenDeLogin";

/** Dias de validade do link gerado pela equipe (dá tempo de chegar pelo WhatsApp). */
export const DIAS_DO_LINK_ADMIN = 3;

/**
 * Link de acesso gerado pela equipe, para mandar por WhatsApp (ex.: enquanto o
 * envio de e-mail não está configurado, ou quando o e-mail não chegou).
 *
 * Usa o mesmo mecanismo do link do e-mail (ver magicLink.ts): uso único, o banco
 * guarda só o hash do token e a página /login/entrar só consome o acesso no botão
 * "Entrar". A diferença é a validade: o do e-mail vale 15 minutos; este, alguns
 * dias. Gerar um novo apaga os links ainda não usados da pessoa, então só o
 * último vale. Devolve null se o influenciador não existe ou não está ativo.
 */
export async function gerarLinkDeAcessoPeloAdmin(opcoes: {
  influencerId: string;
  sessao: SessaoAdmin;
}): Promise<{ link: string } | null> {
  const appBaseUrl = process.env.APP_BASE_URL;
  if (!appBaseUrl) {
    throw new Error("Missing required env var: APP_BASE_URL");
  }

  const influencer = await prisma.influencer.findUnique({
    where: { id: opcoes.influencerId },
    select: { id: true, name: true, status: true },
  });
  if (!influencer || influencer.status !== "ACTIVE") return null;

  const { token, tokenHash } = gerarTokenDeLogin();
  await prisma.loginToken.deleteMany({ where: { influencerId: influencer.id, usedAt: null } });
  await prisma.loginToken.create({
    data: {
      tokenHash,
      influencerId: influencer.id,
      expiresAt: new Date(Date.now() + DIAS_DO_LINK_ADMIN * 24 * 60 * 60 * 1000),
    },
  });

  await registrarAcao(
    opcoes.sessao,
    "influenciador.link_de_acesso",
    influencer.name,
    `válido por ${DIAS_DO_LINK_ADMIN} dias`,
  );
  return { link: `${appBaseUrl}/login/entrar?token=${token}` };
}
