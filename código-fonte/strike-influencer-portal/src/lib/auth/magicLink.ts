import "server-only";
import { prisma } from "@/lib/prisma";
import { sendMagicLinkEmail } from "@/lib/email";
import { formatoDeTokenValido, gerarTokenDeLogin, hashTokenDeLogin } from "@/lib/auth/tokenDeLogin";

const TOKEN_TTL_MS = 15 * 60 * 1000;

/**
 * Cria um token de uso único e envia o link por e-mail.
 *
 * O link aponta para a página /login/entrar, que NÃO consome o token: só o
 * botão "Entrar" (POST) consome. Assim os antivírus de e-mail que abrem links
 * sozinhos (Safe Links do Outlook e afins) não gastam o acesso da pessoa.
 *
 * Se o envio falhar, o token é apagado (não fica um acesso válido que ninguém
 * recebeu) e o erro sobe para quem chamou decidir o que mostrar.
 */
export async function issueAndSendMagicLink(influencer: { id: string; email: string }): Promise<void> {
  const appBaseUrl = process.env.APP_BASE_URL;
  if (!appBaseUrl) {
    throw new Error("Missing required env var: APP_BASE_URL");
  }

  const { token, tokenHash } = gerarTokenDeLogin();
  const criado = await prisma.loginToken.create({
    data: {
      tokenHash,
      influencerId: influencer.id,
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    },
    select: { id: true },
  });

  const magicLink = `${appBaseUrl}/login/entrar?token=${token}`;
  try {
    await sendMagicLinkEmail(influencer.email, magicLink);
  } catch (erro) {
    await prisma.loginToken.delete({ where: { id: criado.id } }).catch(() => {});
    throw erro;
  }
}

/**
 * Só consulta (não consome): o token existe, não foi usado, não venceu e é de
 * influenciador ativo? Usado pela página /login/entrar para mostrar o botão
 * ou o aviso de link vencido.
 */
export async function tokenDeLoginDisponivel(token: unknown): Promise<boolean> {
  if (!formatoDeTokenValido(token)) return false;
  const registro = await prisma.loginToken.findUnique({
    where: { tokenHash: hashTokenDeLogin(token) },
    select: { usedAt: true, expiresAt: true, influencer: { select: { status: true } } },
  });
  return (
    !!registro &&
    registro.usedAt === null &&
    registro.expiresAt > new Date() &&
    registro.influencer.status === "ACTIVE"
  );
}

/**
 * Consome o token (uso único) e devolve o influenciador que pode entrar, ou
 * null. A marcação é uma única operação condicional: com duas requisições
 * simultâneas, só uma altera a linha e só ela entra.
 */
export async function consumirTokenDeLogin(
  token: unknown,
): Promise<{ id: string; sessionVersion: number } | null> {
  if (!formatoDeTokenValido(token)) return null;
  const tokenHash = hashTokenDeLogin(token);

  const marcado = await prisma.loginToken.updateMany({
    where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (marcado.count !== 1) return null;

  const registro = await prisma.loginToken.findUnique({
    where: { tokenHash },
    select: { influencer: { select: { id: true, status: true, sessionVersion: true } } },
  });
  if (!registro || registro.influencer.status !== "ACTIVE") return null;
  return { id: registro.influencer.id, sessionVersion: registro.influencer.sessionVersion };
}
