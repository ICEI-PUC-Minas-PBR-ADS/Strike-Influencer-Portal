import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { comAviso } from "@/lib/shared/aviso";
import { registrarAcao } from "@/lib/admin/auditLog";
import { ContentPostFormSchema } from "@/lib/content/schema";
import { describeContentPost } from "@/lib/content/describe";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";

/**
 * Gestor ou administrador corrige os dados de um conteúdo registrado pelo
 * influenciador (tipo, rede, data, link, modelo, envio, observação). Com o
 * botão "Salvar e marcar conferido" (campo conferir=1), já marca como
 * conferido: a partir daí o conteúdo conta na pontuação das Análises.
 * Edição e conferência vão para o histórico de ações.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  const formData = await request.formData();
  const returnTo = resolveReturnTo(formData.get("returnTo"), "/admin/", "/admin/content");
  const voltarAoFormulario = () =>
    redirecionar(`/admin/content/${id}/edit?error=invalid&returnTo=${encodeURIComponent(returnTo)}`);

  const post = await prisma.contentPost.findUnique({
    where: { id },
    select: { influencerId: true, status: true, influencer: { select: { name: true } } },
  });
  if (!post) return redirecionar("/admin/content");

  const parsed = ContentPostFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return voltarAoFormulario();
  const { type, network, publishedAt, url, shipmentId, productId, note } = parsed.data;

  // O envio precisa ser do mesmo influenciador dono do conteúdo.
  if (shipmentId) {
    const shipment = await prisma.shipment.findFirst({
      where: { id: shipmentId, influencerId: post.influencerId },
      select: { id: true },
    });
    if (!shipment) return voltarAoFormulario();
  }
  // O modelo precisa existir no catálogo.
  if (productId) {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return voltarAoFormulario();
  }

  const conferir = formData.get("conferir") === "1";
  const passaAConferido = conferir && post.status !== "REVIEWED";
  const data = {
    type,
    network,
    publishedAt: parseDateKeyBrazil(publishedAt),
    url: url ?? null,
    shipmentId: shipmentId ?? null,
    productId: productId ?? null,
    note: note ?? null,
    ...(passaAConferido ? { status: "REVIEWED" as const, reviewedAt: new Date() } : {}),
  };
  await prisma.contentPost.update({ where: { id }, data });

  const descricao = describeContentPost(data);
  await registrarAcao(acesso.sessao, "conteudo.editado", post.influencer.name, descricao);
  if (passaAConferido) {
    await registrarAcao(acesso.sessao, "conteudo.conferido", post.influencer.name, descricao);
  }

  return redirecionar(comAviso(returnTo, conferir ? "conteudo-salvo-conferido" : "conteudo-salvo"));
}
