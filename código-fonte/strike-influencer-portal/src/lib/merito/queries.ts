import "server-only";
import { prisma } from "@/lib/prisma";
import { countsAsRevenue } from "@/lib/orders/orderStatus";
import { calculateCommission, taxaNoMes } from "@/lib/influencers/commission";
import { buscarTaxas } from "@/lib/influencers/commissionRates";
import { getMonthRangeBrazil, getRecentMonthOptionsBrazil } from "@/lib/dates/dateRanges";
import {
  calcularCarga,
  montarLinhaDoTempo,
  pecasDoEnvio,
  pontosDoTipo,
  type ConteudoParaCarga,
  type EnvioParaLinhaDoTempo,
  type PagamentoParaLinhaDoTempo,
} from "@/lib/merito/regras";

/** Janela da página Conquistas: os mesmos 12 meses do histórico de pagamentos do Painel. */
const MESES = 12;

function inicioDaJanela() {
  const meses = getRecentMonthOptionsBrazil(MESES);
  return { meses, inicio: getMonthRangeBrazil(meses[meses.length - 1].key).start };
}

/** Conteúdos do influenciador desde `inicio`, no formato das regras de mérito. */
async function buscarConteudos(
  influencerId: string,
  inicio: Date,
): Promise<(ConteudoParaCarga & { shipmentId: string | null })[]> {
  const posts = await prisma.contentPost.findMany({
    where: { influencerId, publishedAt: { gte: inicio } },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      network: true,
      status: true,
      publishedAt: true,
      url: true,
      shipmentId: true,
      product: { select: { title: true } },
    },
  });
  return posts.map((post) => ({
    id: post.id,
    type: post.type,
    network: post.network,
    status: post.status,
    publishedAt: post.publishedAt,
    url: post.url,
    shipmentId: post.shipmentId,
    produto: post.product?.title ?? null,
  }));
}

/**
 * Carga do mês de um influenciador (a barra do Painel e do perfil no admin):
 * pontos, nível, anilhas, recorde e frequência. Uma consulta só.
 */
export async function getCargaDoInfluenciador(influencerId: string, agora: Date = new Date()) {
  const { inicio } = inicioDaJanela();
  return calcularCarga(await buscarConteudos(influencerId, inicio), agora);
}

/**
 * Tudo da página Conquistas (/dashboard/conquistas): a carga do mês, o que os
 * conteúdos renderam nos últimos 12 meses (pontos, peças recebidas, comissões
 * pagas), cada envio com o que foi postado com ele e a linha do tempo.
 *
 * Custos de envio NÃO saem daqui: são da equipe, não do influenciador.
 */
export async function getConquistasDoInfluenciador(influencerId: string, agora: Date = new Date()) {
  const { meses, inicio } = inicioDaJanela();

  const [conteudos, enviosDoBanco, pagamentosDoBanco, cupom, linhasDeTaxa] = await Promise.all([
    buscarConteudos(influencerId, inicio),
    prisma.shipment.findMany({
      where: { influencerId, shippedAt: { gte: inicio } },
      orderBy: { shippedAt: "desc" },
      select: {
        id: true,
        shippedAt: true,
        collection: { select: { name: true } },
        items: { select: { quantity: true, product: { select: { title: true } } } },
      },
    }),
    prisma.commissionPayment.findMany({
      where: { influencerId, paid: true, month: { in: meses.map((m) => m.key) } },
      select: { month: true, paidAt: true, updatedAt: true },
    }),
    prisma.coupon.findUnique({ where: { influencerId }, select: { id: true } }),
    buscarTaxas([influencerId]).then((mapa) => mapa.get(influencerId) ?? []),
  ]);

  // Comissão de cada mês pago, na mesma conta do histórico de pagamentos do Painel.
  const pedidos = cupom
    ? await prisma.order.findMany({
        where: { couponId: cupom.id, orderedAt: { gte: inicio } },
        select: { status: true, valueProducts: true, orderedAt: true },
      })
    : [];
  const pagamentos: PagamentoParaLinhaDoTempo[] = pagamentosDoBanco.map((pagamento) => {
    const { start, end } = getMonthRangeBrazil(pagamento.month);
    const valorDosProdutos = pedidos
      .filter((p) => countsAsRevenue(p.status) && p.orderedAt >= start && p.orderedAt < end)
      .reduce((soma, p) => soma + Number(p.valueProducts ?? 0), 0);
    return {
      mes: pagamento.month,
      pagoEm: pagamento.paidAt ?? pagamento.updatedAt,
      valor: calculateCommission(valorDosProdutos, taxaNoMes(linhasDeTaxa, pagamento.month)),
    };
  });

  const envios: EnvioParaLinhaDoTempo[] = enviosDoBanco.map((envio) => ({
    id: envio.id,
    shippedAt: envio.shippedAt,
    colecao: envio.collection?.name ?? null,
    itens: envio.items.map((item) => ({ quantidade: item.quantity, produto: item.product.title })),
  }));

  // Conteúdos conferidos ligados a cada envio (o que a peça virou).
  const conferidos = conteudos.filter((c) => c.status === "REVIEWED");
  const ligadosPorEnvio = new Map<string, typeof conferidos>();
  for (const conteudo of conferidos) {
    if (!conteudo.shipmentId) continue;
    const lista = ligadosPorEnvio.get(conteudo.shipmentId) ?? [];
    lista.push(conteudo);
    ligadosPorEnvio.set(conteudo.shipmentId, lista);
  }

  const totais = {
    conteudos: conferidos.length,
    pontos: conferidos.reduce((soma, c) => soma + pontosDoTipo(c.type), 0),
    envios: envios.length,
    pecas: envios.reduce((soma, envio) => soma + pecasDoEnvio(envio), 0),
    comissaoPaga: pagamentos.reduce((soma, p) => soma + p.valor, 0),
    mesesPagos: pagamentos.filter((p) => p.valor > 0).length,
  };

  return {
    carga: calcularCarga(conteudos, agora),
    totais,
    envios: envios.map((envio) => {
      const ligados = ligadosPorEnvio.get(envio.id) ?? [];
      const contagem: Partial<Record<ConteudoParaCarga["type"], number>> = {};
      for (const c of ligados) contagem[c.type] = (contagem[c.type] ?? 0) + 1;
      return {
        envio,
        pecas: pecasDoEnvio(envio),
        conteudos: ligados.length,
        pontos: ligados.reduce((soma, c) => soma + pontosDoTipo(c.type), 0),
        contagem,
      };
    }),
    linhaDoTempo: montarLinhaDoTempo({
      conteudos,
      envios,
      pagamentos,
      conteudosPorEnvio: new Map([...ligadosPorEnvio].map(([id, lista]) => [id, lista.length])),
    }),
  };
}

export type ConquistasDoInfluenciador = Awaited<ReturnType<typeof getConquistasDoInfluenciador>>;

/**
 * Para o Panorama: o último conteúdo conferido de cada influenciador ativo e
 * desde quando ele está no programa, para achar quem está parado.
 */
export async function getUltimoConteudoDosAtivos() {
  const [ativos, ultimos] = await Promise.all([
    prisma.influencer.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, createdAt: true },
      orderBy: { name: "asc" },
    }),
    prisma.contentPost.groupBy({
      by: ["influencerId"],
      where: { status: "REVIEWED" },
      _max: { publishedAt: true },
    }),
  ]);
  const ultimoPorInfluenciador = new Map(ultimos.map((linha) => [linha.influencerId, linha._max.publishedAt]));
  return ativos.map((influencer) => ({
    id: influencer.id,
    name: influencer.name,
    desde: influencer.createdAt,
    ultimoConteudo: ultimoPorInfluenciador.get(influencer.id) ?? null,
  }));
}

/**
 * Resumo do influenciador para a equipe (topo do perfil no admin): envios,
 * último conteúdo conferido e o que está esperando conferência.
 */
export async function getResumoParaEquipe(influencerId: string) {
  const [envios, ultimoEnvio, ultimoConteudo, pendentes] = await Promise.all([
    prisma.shipment.count({ where: { influencerId } }),
    prisma.shipment.findFirst({ where: { influencerId }, orderBy: { shippedAt: "desc" }, select: { shippedAt: true } }),
    prisma.contentPost.findFirst({
      where: { influencerId, status: "REVIEWED" },
      orderBy: { publishedAt: "desc" },
      select: { publishedAt: true },
    }),
    prisma.contentPost.count({ where: { influencerId, status: "PENDING_REVIEW" } }),
  ]);
  return {
    envios,
    ultimoEnvio: ultimoEnvio?.shippedAt ?? null,
    ultimoConteudo: ultimoConteudo?.publishedAt ?? null,
    pendentes,
  };
}
