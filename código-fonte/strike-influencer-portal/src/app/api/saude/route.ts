import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Saúde do app para o Docker (healthcheck), o deploy e o monitor externo:
 * 200 quando o app responde e o banco aceita consulta; 503 se o banco caiu.
 * Não expõe nada além disso e não exige sessão.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "banco-indisponivel" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
