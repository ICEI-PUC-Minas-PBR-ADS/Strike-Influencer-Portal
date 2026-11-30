import { NextRequest, NextResponse } from "next/server";
import { createInfluencerSession } from "@/lib/auth/session";
import { consumirTokenDeLogin } from "@/lib/auth/magicLink";
import { formatoDeTokenValido } from "@/lib/auth/tokenDeLogin";

/**
 * GET (links de e-mails antigos e de qualquer robô que abra o link): NÃO
 * consome o token. Só leva à página /login/entrar, onde a pessoa confirma com
 * o botão "Entrar".
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const destino = formatoDeTokenValido(token)
    ? `/login/entrar?token=${encodeURIComponent(token)}`
    : "/login?error=expired";
  return NextResponse.redirect(new URL(destino, request.url), 303);
}

/** POST do botão "Entrar": consome o token (uso único) e abre a sessão. */
export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const influencer = await consumirTokenDeLogin(formData.get("token"));
  if (!influencer) {
    return NextResponse.redirect(new URL("/login?error=expired", request.url), 303);
  }

  await createInfluencerSession(influencer);
  return NextResponse.redirect(new URL("/dashboard", request.url), 303);
}
