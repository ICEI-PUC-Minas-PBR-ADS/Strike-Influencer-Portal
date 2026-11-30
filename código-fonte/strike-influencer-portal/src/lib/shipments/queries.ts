import "server-only";
import { prisma } from "@/lib/prisma";
import { computeRoi } from "@/lib/analytics/roi";
import { computeShipmentInvestment } from "@/lib/shipments/investment";
import { getShipmentReturnsBatch } from "@/lib/shipments/returns";
import { resolvePage } from "@/lib/shared/pagination";

/**
 * Listagem de envios do admin (/admin/shipments) com retorno por envio e
 * totais do período, além das listas dos filtros. Mesmas contas de antes da
 * extração (AR-07). A lista é paginada no servidor (FE-08); os totais e o
 * retorno continuam calculados sobre todos os envios do filtro.
 */
export async function getAdminShipmentRows(options: {
  start: Date;
  end: Date;
  influencerId?: string;
  collectionId?: string;
  windowDays: number;
  page?: string;
}) {
  const { start, end, influencerId, collectionId, windowDays } = options;
  const where = {
    shippedAt: { gte: start, lt: end },
    ...(influencerId ? { influencerId } : {}),
    ...(collectionId ? { collectionId } : {}),
  };

  const [influencers, collections, allShipments] = await Promise.all([
    prisma.influencer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
    // Só o necessário para investimento e retorno, de todos os envios do filtro.
    prisma.shipment.findMany({
      where,
      select: {
        id: true,
        influencerId: true,
        shippedAt: true,
        shippingFee: true,
        items: { select: { quantity: true, unitCost: true } },
      },
    }),
  ]);

  const pagina = resolvePage(options.page, allShipments.length);
  const [returns, shipments] = await Promise.all([
    getShipmentReturnsBatch(allShipments, windowDays),
    prisma.shipment.findMany({
      where,
      orderBy: [{ shippedAt: "desc" }, { id: "asc" }],
      skip: pagina.skip,
      take: pagina.take,
      include: {
        influencer: { select: { id: true, name: true } },
        collection: { select: { id: true, name: true } },
        items: { include: { product: { select: { title: true } } } },
      },
    }),
  ]);

  const rows = shipments.map((shipment) => ({
    shipment,
    ...computeShipmentInvestment(shipment),
    shipmentReturn: returns.get(shipment.id)!,
  }));

  let totalInvestment = 0;
  let totalRevenue = 0;
  for (const shipment of allShipments) {
    totalInvestment += computeShipmentInvestment(shipment).total;
    totalRevenue += returns.get(shipment.id)!.revenue;
  }
  const totalRoi = computeRoi(totalRevenue, totalInvestment);
  const distinctInfluencers = new Set(allShipments.map((s) => s.influencerId)).size;

  return {
    influencers,
    collections,
    rows,
    pagina,
    totalShipments: allShipments.length,
    totalInvestment,
    totalRevenue,
    totalRoi,
    distinctInfluencers,
  };
}

/** Detalhe de um envio (/admin/shipments/[id]), com influenciador, coleção, itens e conteúdos. */
export async function getShipmentDetail(id: string) {
  return prisma.shipment.findUnique({
    where: { id },
    include: {
      influencer: { select: { id: true, name: true, coupon: { select: { code: true } } } },
      collection: { select: { name: true } },
      items: { include: { product: { select: { title: true } } } },
      contentPosts: { orderBy: { publishedAt: "desc" } },
    },
  });
}

/** Listas dos selects do formulário de envio: influenciadores ativos, coleções e produtos. */
export async function getShipmentFormOptions() {
  const [influencers, collections, products] = await Promise.all([
    prisma.influencer.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, costPerItem: true } }),
  ]);
  return { influencers, collections, products };
}

/** Envio com itens mais as listas dos selects, para a tela de edição. */
export async function getShipmentForEdit(id: string) {
  const [shipment, influencers, collections, products] = await Promise.all([
    prisma.shipment.findUnique({ where: { id }, include: { items: true } }),
    prisma.influencer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, costPerItem: true } }),
  ]);
  return { shipment, influencers, collections, products };
}
