import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";
import { prisma } from "@/lib/prisma";
import { parseShipmentForm, resolveCollectionId } from "@/lib/shipments/schema";

export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const parsed = parseShipmentForm(await request.formData());

  if (!parsed) {
    return redirecionar("/admin/shipments/new?error=invalid");
  }

  const { influencerId, collectionId, newCollectionName, shippedAt, shippingFee, note } = parsed.fields;

  await prisma.shipment.create({
    data: {
      influencerId,
      collectionId: await resolveCollectionId(collectionId, newCollectionName),
      shippedAt: parseDateKeyBrazil(shippedAt),
      shippingFee,
      note,
      items: { create: parsed.items },
    },
  });

  return redirecionar("/admin/shipments?ok=envio-criado");
}
