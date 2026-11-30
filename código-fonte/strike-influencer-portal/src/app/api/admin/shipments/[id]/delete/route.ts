import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  await prisma.shipment.deleteMany({ where: { id } });

  return NextResponse.redirect(new URL("/admin/shipments?ok=envio-excluido", request.url), 303);
}
