import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { comAviso } from "@/lib/shared/aviso";
import { AdminContentPostFormSchema } from "@/lib/content/schema";
import { describeContentPost } from "@/lib/content/describe";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";

/**
 * Gestor ou dono registra um conteúdo em nome do influenciador. Registrado
 * pela equipe, já nasce conferido (conta na pontuação e nas metas) e vai para
 * o histórico de ações.
 */
export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const parsed = AdminContentPostFormSchema.safeParse(Object.fromEntries(formData));
  const voltar = () => {
    const influencerId = typeof formData.get("influencerId") === "string" ? String(formData.get("influencerId")) : "";
    const extra = influencerId ? `&influencerId=${encodeURIComponent(influencerId.slice(0, 40))}` : "";
    return redirecionar(`/admin/content/new?error=invalid${extra}`);
  };
  if (!parsed.success) return voltar();
  const { influencerId, type, network, publishedAt, url, shipmentId, productId, note } = parsed.data;

  const influencer = await prisma.influencer.findFirst({
    where: { id: influencerId, status: { not: "PENDING" } },
    select: { id: true, name: true },
  });
  if (!influencer) return voltar();
  // O envio precisa ser do mesmo influenciador.
  if (shipmentId) {
    const shipment = await prisma.shipment.findFirst({ where: { id: shipmentId, influencerId }, select: { id: true } });
    if (!shipment) return voltar();
  }
  // O modelo precisa existir no catálogo.
  if (productId) {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return voltar();
  }

  const agora = new Date();
  const data = {
    influencerId,
    type,
    network,
    publishedAt: parseDateKeyBrazil(publishedAt),
    url: url ?? null,
    shipmentId: shipmentId ?? null,
    productId: productId ?? null,
    note: note ?? null,
    status: "REVIEWED" as const,
    reviewedAt: agora,
  };
  await prisma.contentPost.create({ data });
  await registrarAcao(acesso.sessao, "conteudo.registrado", influencer.name, describeContentPost(data));

  return redirecionar(comAviso("/admin/content?status=all", "conteudo-registrado-equipe"));
}
