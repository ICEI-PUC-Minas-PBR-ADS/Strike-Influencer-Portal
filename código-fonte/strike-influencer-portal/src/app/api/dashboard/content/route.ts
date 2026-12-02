import { NextRequest, NextResponse } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { ContentPostFormSchema } from "@/lib/content/schema";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";
import { prisma } from "@/lib/prisma";

/** Registra um conteúdo publicado pelo influenciador logado. Nasce como "aguardando conferência". */
export async function POST(request: NextRequest) {
  const session = await verifyInfluencerSession();
  // Registro pelo influenciador oculto por enquanto (lib/content/feature.ts).
  if (!conteudoDoInfluenciadorAtivo()) return new NextResponse("Not found", { status: 404 });
  const backTo = (query: string) => redirecionar(`/dashboard/content${query}`);

  const parsed = ContentPostFormSchema.safeParse(Object.fromEntries(await request.formData()));
  if (!parsed.success) return backTo("?error=invalid");

  const { type, network, publishedAt, url, shipmentId, productId, note } = parsed.data;

  // O envio relacionado precisa pertencer ao próprio influenciador.
  if (shipmentId) {
    const shipment = await prisma.shipment.findFirst({
      where: { id: shipmentId, influencerId: session.influencerId },
      select: { id: true },
    });
    if (!shipment) return backTo("?error=invalid");
  }

  // O modelo precisa existir no catálogo (FT-01b).
  if (productId) {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return backTo("?error=invalid");
  }

  await prisma.contentPost.create({
    data: {
      influencerId: session.influencerId,
      shipmentId: shipmentId ?? null,
      productId: productId ?? null,
      type,
      network,
      publishedAt: parseDateKeyBrazil(publishedAt),
      url: url ?? null,
      note: note ?? null,
    },
  });

  return backTo("?ok=conteudo-registrado");
}
