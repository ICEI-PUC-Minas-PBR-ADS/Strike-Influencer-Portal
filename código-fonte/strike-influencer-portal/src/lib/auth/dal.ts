import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { prisma } from "@/lib/prisma";
import {
  deleteInfluencerSession,
  getAdminSessionFromCookies,
  getInfluencerSessionFromCookies,
} from "@/lib/auth/session";
import { type AdminRole, temNivel } from "@/lib/auth/adminRoles";
import { sessaoAindaValida } from "@/lib/auth/versaoDeSessao";

/** Admin logado, já conferido no banco. */
export interface SessaoAdmin {
  adminId: string;
  name: string;
  email: string;
  role: AdminRole;
}

/**
 * Além da assinatura do cookie, confere no banco se o admin ainda existe, está
 * ativo e não trocou a senha depois do login. Com cache() para uma renderização
 * não repetir a consulta.
 */
const obterSessaoAdmin = cache(async (): Promise<SessaoAdmin | null> => {
  const session = await getAdminSessionFromCookies();
  if (!session) return null;
  const admin = await prisma.adminUser.findUnique({
    where: { id: session.adminId },
    select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true },
  });
  if (!admin || !admin.active || admin.sessionVersion !== session.sv) return null;
  return { adminId: admin.id, name: admin.name, email: admin.email, role: admin.role };
});

/** Para onde a tela manda quem não tem o nível exigido. */
export const CAMINHO_SEM_PERMISSAO = "/admin?erro=sem-permissao";

/**
 * Para páginas: redireciona ao login sem sessão válida e ao painel, com aviso,
 * quando o nível do admin é menor que o exigido.
 */
export async function verifyAdminSession(minimo: AdminRole = "VIEWER"): Promise<SessaoAdmin> {
  const sessao = await obterSessaoAdmin();
  if (!sessao) {
    redirect("/admin/login");
  }
  if (!temNivel(sessao.role, minimo)) {
    redirect(CAMINHO_SEM_PERMISSAO);
  }
  return sessao;
}

/**
 * Para rotas: devolve a sessão ou a resposta que a rota deve retornar (401 sem
 * sessão; 303 de volta ao painel sem o nível, porque as rotas respondem a
 * formulários e a pessoa precisa ver o aviso).
 */
export async function verificarAcessoDaRota(
  request: Request,
  minimo: AdminRole = "MANAGER",
): Promise<
  { sessao: SessaoAdmin; resposta?: undefined } | { sessao?: undefined; resposta: NextResponse }
> {
  const sessao = await obterSessaoAdmin();
  if (!sessao) {
    return { resposta: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (!temNivel(sessao.role, minimo)) {
    return { resposta: redirecionar(CAMINHO_SEM_PERMISSAO) };
  }
  return { sessao };
}

/**
 * Além da assinatura do cookie, confere no banco se o influenciador ainda está
 * ativo e se não trocou a senha depois do login (sessionVersion): desativar
 * alguém no admin ou trocar a senha encerra as outras sessões na hora, e não
 * só quando o cookie expirar.
 */
export const verifyInfluencerSession = cache(async () => {
  const session = await getInfluencerSessionFromCookies();
  if (!session) {
    redirect("/login");
  }

  const influencer = await prisma.influencer.findUnique({
    where: { id: session.influencerId },
    select: { status: true, sessionVersion: true },
  });
  if (
    influencer?.status !== "ACTIVE" ||
    !sessaoAindaValida(session.sv, influencer.sessionVersion)
  ) {
    // Em rota dá para apagar o cookie; numa página o Next não permite, e o
    // redirecionamento já basta, porque esta conferência roda em toda tela.
    try {
      await deleteInfluencerSession();
    } catch {
      // página: segue só com o redirecionamento
    }
    redirect("/login");
  }

  return session;
});
