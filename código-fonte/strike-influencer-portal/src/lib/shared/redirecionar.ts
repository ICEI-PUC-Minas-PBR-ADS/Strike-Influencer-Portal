import { NextResponse } from "next/server";

export type StatusDeRedirecionamento = 301 | 302 | 303 | 307 | 308;

/**
 * Redirecionamento RELATIVO (cabeçalho `Location: /caminho`), resolvido pelo
 * navegador a partir do endereço que ele está usando.
 *
 * Por que não `new URL(caminho, request.url)`: no Docker (Next.js standalone)
 * o `request.url` traz o endereço interno do servidor (http://0.0.0.0:3000),
 * e atrás de um proxy o protocolo e o host também podem não ser os públicos.
 * O caminho relativo funciona igual na Vercel, no contêiner e atrás de qualquer
 * proxy, e não depende do cabeçalho Host (que o cliente controla).
 *
 * Só aceita caminhos internos ("/..."); endereços externos continuam com
 * NextResponse.redirect(url).
 */
export function redirecionar(caminho: string, status: StatusDeRedirecionamento = 303): NextResponse {
  if (!caminho.startsWith("/") || caminho.startsWith("//") || caminho.includes("\\")) {
    throw new Error(`redirecionar aceita só caminhos internos: ${caminho}`);
  }
  return new NextResponse(null, { status, headers: { Location: caminho } });
}
