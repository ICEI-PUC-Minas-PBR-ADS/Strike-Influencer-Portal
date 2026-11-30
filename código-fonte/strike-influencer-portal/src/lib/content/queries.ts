import "server-only";
import { prisma } from "@/lib/prisma";
import { resolvePage } from "@/lib/shared/pagination";

/** Envios e catálogo (para os selects do formulário) e os conteúdos do influenciador, para /dashboard/content. */
export async function getInfluencerContentData(influencerId: string) {
  const [shipments, products, posts] = await Promise.all([
    prisma.shipment.findMany({
      where: { influencerId },
      orderBy: { shippedAt: "desc" },
      include: { collection: true, items: { include: { product: { select: { title: true } } } } },
    }),
    prisma.product.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
    prisma.contentPost.findMany({
      where: { influencerId },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      include: { shipment: { include: { collection: true } }, product: { select: { title: true } } },
    }),
  ]);
  return { shipments, products, posts };
}

/** Conteúdos para a tela de conferência do admin (/admin/content), com os filtros da URL, paginados (FE-08). */
export async function getAdminContentData(options: {
  statusFilter: "all" | "pending";
  influencerId?: string;
  page?: string;
}) {
  const { statusFilter, influencerId } = options;
  const where = {
    ...(statusFilter === "pending" ? { status: "PENDING_REVIEW" as const } : {}),
    ...(influencerId ? { influencerId } : {}),
  };
  const [influencers, total] = await Promise.all([
    prisma.influencer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.contentPost.count({ where }),
  ]);
  const pagina = resolvePage(options.page, total);
  const posts = await prisma.contentPost.findMany({
    where,
    orderBy: [{ status: "desc" }, { publishedAt: "desc" }, { id: "asc" }],
    skip: pagina.skip,
    take: pagina.take,
    include: {
      influencer: { select: { id: true, name: true } },
      shipment: { select: { id: true, shippedAt: true, collection: { select: { name: true } } } },
      product: { select: { title: true } },
    },
  });
  return { influencers, posts, pagina };
}
