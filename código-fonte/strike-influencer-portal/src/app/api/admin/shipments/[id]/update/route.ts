import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";
import { prisma } from "@/lib/prisma";
import { parseShipmentForm, resolveCollectionId } from "@/lib/shipments/schema";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const parsed = parseShipmentForm(await request.formData());

  if (!parsed) {
    return NextResponse.redirect(new URL(`/admin/shipments/${id}/edit?error=invalid`, request.url), 303);
  }

  const { influencerId, collectionId, newCollectionName, shippedAt, shippingFee, note } = parsed.fields;
  const resolvedCollectionId = await resolveCollectionId(collectionId, newCollectionName);

  // Os itens são substituídos por inteiro: apaga os antigos e recria na mesma transação.
  await prisma.$transaction([
    prisma.shipmentItem.deleteMany({ where: { shipmentId: id } }),
    prisma.shipment.update({
      where: { id },
      data: {
        influencerId,
        collectionId: resolvedCollectionId ?? null,
        shippedAt: parseDateKeyBrazil(shippedAt),
        shippingFee,
        note: note ?? null,
        items: { create: parsed.items },
      },
    }),
  ]);

  return NextResponse.redirect(new URL("/admin/shipments?ok=envio-salvo", request.url), 303);
}
