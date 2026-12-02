import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnWindowDays } from "@/lib/shipments/returns";

const ReturnNoteSchema = z.object({
  returnNote: z.string().trim().max(2000),
  windowDays: z.string().optional(),
});

/** Salva a observação livre da equipe sobre o retorno do envio e volta ao detalhe, mantendo a janela escolhida. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const parsed = ReturnNoteSchema.safeParse(Object.fromEntries(await request.formData()));

  const detailUrl = (suffix: string) => {
    const windowDays = resolveReturnWindowDays(parsed.success ? parsed.data.windowDays : undefined);
    return `/admin/shipments/${id}?windowDays=${windowDays}&${suffix}`;
  };

  if (!parsed.success) return redirecionar(detailUrl("error=invalid"));

  const shipment = await prisma.shipment.findUnique({ where: { id }, select: { id: true } });
  if (!shipment) return redirecionar("/admin/shipments");

  await prisma.shipment.update({
    where: { id },
    data: { returnNote: parsed.data.returnNote === "" ? null : parsed.data.returnNote },
  });

  return redirecionar(detailUrl("saved=1"));
}
