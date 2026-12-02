import "server-only";
import type { InfluencerStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { countsAsRevenue, ehEstornoAposPagamento } from "@/lib/orders/orderStatus";
import {
  calculateCommission,
  comissaoEmCentavos,
  mesDe,
  paraCentavos,
  taxaNoMes,
} from "@/lib/influencers/commission";
import { buscarTaxas, comissoesNoPeriodo } from "@/lib/influencers/commissionRates";
import { EMPTY_ORDER_TOTALS, sumOrdersByCoupon } from "@/lib/orders/aggregates";
import { resolvePage } from "@/lib/shared/pagination";
import { CONTENT_TYPE_POINTS } from "@/lib/analytics/contentPoints";
import {
  addDays,
  formatDateKeyBrazil,
  getCurrentMonthKeyBrazil,
  getCurrentMonthRangeBrazil,
  getMonthRangeBrazil,
  getRecentMonthOptionsBrazil,
  parseDateParamBrazil,
} from "@/lib/dates/dateRanges";

const HISTORY_MONTHS = 12;

/**
 * Tudo que a página /dashboard mostra, nas mesmas contas de antes da extração
 * (AR-07): métricas do período filtrado, comissão do mês corrente, histórico
 * de pagamentos e cliques. Sem filtro próprio, o período padrão é o mês atual.
 */
export async function getInfluencerDashboardData(
  influencerId: string,
  from: string | undefined,
  to: string | undefined,
  pageParam?: string,
) {
  const influencer = await prisma.influencer.findUniqueOrThrow({
    where: { id: influencerId },
    include: { coupon: true },
  });

  const { start: monthStart, end: monthEnd } = getCurrentMonthRangeBrazil();
  const defaultFrom = formatDateKeyBrazil(monthStart);
  const defaultTo = formatDateKeyBrazil(new Date(monthEnd.getTime() - 1));

  // Data malformada na URL cai no padrão (mês atual) em vez de derrubar a
  // página (TD-01); o formulário reflete o valor efetivamente usado.
  const effectiveFrom = from && parseDateParamBrazil(from) ? from : defaultFrom;
  const effectiveTo = to && parseDateParamBrazil(to) ? to : defaultTo;

  // Intervalo [início do primeiro dia, início do dia seguinte ao último), como
  // nas demais telas; o último dia entra inteiro, até o último milissegundo.
  const fromDate = new Date(`${effectiveFrom}T00:00:00-03:00`);
  const toDate = addDays(new Date(`${effectiveTo}T00:00:00-03:00`), 1);

  const couponId = influencer.coupon?.id;
  const periodWhere = { couponId, orderedAt: { gte: fromDate, lt: toDate } };

  // Somas do período feitas no banco (TD-02); a lista de pedidos é paginada (FE-08).
  const [periodTotals, orderTotal] = couponId
    ? await Promise.all([
        sumOrdersByCoupon([couponId], fromDate, toDate).then((map) => map.get(couponId) ?? EMPTY_ORDER_TOTALS),
        prisma.order.count({ where: periodWhere }),
      ])
    : [EMPTY_ORDER_TOTALS, 0];
  const pagina = resolvePage(pageParam, orderTotal);
  // Taxa de comissão do influenciador mês a mês (padrão de 5% quando não há taxa própria).
  const linhasDeTaxa = (await buscarTaxas([influencerId])).get(influencerId) ?? [];
  const orders = couponId
    ? (
        await prisma.order.findMany({
          where: periodWhere,
          orderBy: { orderedAt: "desc" },
          skip: pagina.skip,
          take: pagina.take,
        })
      ).map((pedido) => ({ ...pedido, taxaPontosBase: taxaNoMes(linhasDeTaxa, mesDe(pedido.orderedAt)) }))
    : [];

  const { revenue, productValue, discount: discountGiven, orderCount } = periodTotals;
  const aov = orderCount > 0 ? revenue / orderCount : 0;
  // O período filtrado pode cruzar meses com taxas diferentes.
  const commission = couponId
    ? ((
        await comissoesNoPeriodo(
          [{ id: influencerId, couponId }],
          fromDate,
          toDate,
          new Map([[couponId, productValue]]),
          new Map([[influencerId, linhasDeTaxa]]),
        )
      ).get(influencerId) ?? 0)
    : 0;

  const monthRate = taxaNoMes(linhasDeTaxa, getCurrentMonthKeyBrazil());
  const monthProductValue = couponId
    ? ((await sumOrdersByCoupon([couponId], monthStart, monthEnd)).get(couponId) ?? EMPTY_ORDER_TOTALS).productValue
    : 0;
  const monthCommission = calculateCommission(monthProductValue, monthRate);

  const currentMonthPayment = await prisma.commissionPayment.findUnique({
    where: {
      influencerId_month: { influencerId, month: getCurrentMonthKeyBrazil() },
    },
  });
  const isCommissionPaid = currentMonthPayment?.paid ?? false;

  const historyMonths = getRecentMonthOptionsBrazil(HISTORY_MONTHS);
  const { start: historyStart } = getMonthRangeBrazil(historyMonths[historyMonths.length - 1].key);

  const historyOrders = influencer.coupon
    ? await prisma.order.findMany({
        where: { couponId: influencer.coupon.id, orderedAt: { gte: historyStart } },
        select: { status: true, valueProducts: true, orderedAt: true },
      })
    : [];

  const historyPayments = await prisma.commissionPayment.findMany({
    where: {
      influencerId,
      month: { in: historyMonths.map((m) => m.key) },
    },
  });
  const paidByMonth = new Map(historyPayments.map((p) => [p.month, p.paid]));

  const commissionHistory = historyMonths.map(({ key, label }) => {
    const { start, end } = getMonthRangeBrazil(key);
    const productValueForMonth = historyOrders
      .filter((o) => countsAsRevenue(o.status) && o.orderedAt >= start && o.orderedAt < end)
      .reduce((sum, o) => sum + Number(o.valueProducts ?? 0), 0);
    const commissionForMonth = calculateCommission(productValueForMonth, taxaNoMes(linhasDeTaxa, key));
    return { key, label, commissionForMonth, paid: paidByMonth.get(key) ?? false };
  });

  const totalClicks = await prisma.clickEvent.count({
    where: { utmLink: { influencerId } },
  });

  return {
    influencer,
    effectiveFrom,
    effectiveTo,
    orders,
    pagina,
    orderCount,
    revenue,
    discountGiven,
    aov,
    commission,
    monthStart,
    monthRate,
    monthProductValue,
    monthCommission,
    isCommissionPaid,
    commissionHistory,
    totalClicks,
  };
}

/**
 * Linhas da listagem de influenciadores do admin (/admin): receita, pedidos e
 * comissão do mês selecionado por influenciador, mais os totais do rodapé.
 * Mesmas contas de antes da extração (AR-07). Busca por nome, e-mail ou cupom
 * e paginação no servidor (FE-08); o rodapé soma TODOS os que batem com a
 * busca, não só a página.
 */
export async function getAdminInfluencerRows(
  selectedMonth: string,
  options: { q?: string; page?: string } = {},
) {
  const { start: monthStart, end: monthEnd } = getMonthRangeBrazil(selectedMonth);
  const { q } = options;

  const where: Prisma.InfluencerWhereInput = {
    status: { not: "PENDING" },
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { coupon: { code: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  // Todos os que batem (só id e cupom), para os totais do rodapé e a contagem.
  const matching = await prisma.influencer.findMany({
    where,
    select: { id: true, coupon: { select: { id: true } } },
  });
  const pagina = resolvePage(options.page, matching.length);
  const couponIds = matching.flatMap((influencer) => (influencer.coupon ? [influencer.coupon.id] : []));

  const [influencers, ordersByCoupon, payments, estornados, taxas, conteudosDoMes] = await Promise.all([
    prisma.influencer.findMany({
      where,
      // Desempate por nome: cadastros criados no mesmo instante (semeadura) ficavam em ordem aleatória.
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
      skip: pagina.skip,
      take: pagina.take,
      include: { coupon: true },
    }),
    // Somas do mês feitas no banco, uma consulta para todos os cupons (TD-02).
    sumOrdersByCoupon(couponIds, monthStart, monthEnd),
    prisma.commissionPayment.findMany({
      where: { month: selectedMonth, influencerId: { in: matching.map((influencer) => influencer.id) } },
      select: { influencerId: true, paid: true, paidAt: true },
    }),
    // Pedidos do mês que deixaram de contar como venda (estorno, cancelamento,
    // chargeback). Cruzados com o pagamento do mês para achar o "estorno após
    // pagamento": a comissão já foi paga incluindo esses pedidos.
    couponIds.length
      ? prisma.order.findMany({
          where: {
            couponId: { in: couponIds },
            orderedAt: { gte: monthStart, lt: monthEnd },
            reversedAt: { not: null },
          },
          select: { couponId: true, valueProducts: true, reversedAt: true },
        })
      : Promise.resolve([]),
    // Taxa de comissão de cada um no mês escolhido (padrão de 5% sem taxa própria).
    buscarTaxas(
      matching.map((influencer) => influencer.id),
      selectedMonth,
    ),
    // Carga de conteúdo do mês (conteúdos conferidos por tipo), a mesma das Conquistas.
    prisma.contentPost.groupBy({
      by: ["influencerId", "type"],
      where: {
        status: "REVIEWED",
        publishedAt: { gte: monthStart, lt: monthEnd },
        influencerId: { in: matching.map((influencer) => influencer.id) },
      },
      _count: { _all: true },
    }),
  ]);
  const cargaPorInfluenciador = new Map<string, number>();
  for (const grupo of conteudosDoMes) {
    cargaPorInfluenciador.set(
      grupo.influencerId,
      (cargaPorInfluenciador.get(grupo.influencerId) ?? 0) + grupo._count._all * (CONTENT_TYPE_POINTS[grupo.type] ?? 0),
    );
  }
  const paymentByInfluencer = new Map(payments.map((payment) => [payment.influencerId, payment]));

  const commissionOf = (influencer: { id: string; coupon: { id: string } | null }) => {
    const totals = (influencer.coupon && ordersByCoupon.get(influencer.coupon.id)) ?? EMPTY_ORDER_TOTALS;
    const pagamento = paymentByInfluencer.get(influencer.id);
    const taxa = taxaNoMes(taxas.get(influencer.id) ?? [], selectedMonth);

    // Estorno após pagamento: só sinaliza (o histórico não é reescrito). O
    // valor é a comissão que foi paga sobre esses pedidos, em centavos inteiros.
    const estornosAposPagamento = influencer.coupon
      ? estornados.filter(
          (o) => o.couponId === influencer.coupon!.id && ehEstornoAposPagamento(o.reversedAt, pagamento),
        )
      : [];
    const estornoAposPagamento =
      estornosAposPagamento.length > 0
        ? {
            pedidos: estornosAposPagamento.length,
            comissaoCentavos: estornosAposPagamento.reduce(
              (soma, o) => soma + comissaoEmCentavos(paraCentavos(o.valueProducts), taxa),
              0,
            ),
          }
        : null;

    return {
      totals,
      taxa,
      monthCommission: calculateCommission(totals.productValue, taxa),
      isPaid: pagamento?.paid ?? false,
      estornoAposPagamento,
    };
  };

  const rows = influencers.map((influencer) => {
    const { totals, taxa, monthCommission, isPaid, estornoAposPagamento } = commissionOf(influencer);
    return {
      influencer,
      commissionRate: taxa,
      monthRevenue: totals.revenue,
      monthOrderCount: totals.orderCount,
      monthCommission,
      isPaid,
      estornoAposPagamento,
      monthContentPoints: cargaPorInfluenciador.get(influencer.id) ?? 0,
    };
  });

  let totalMonthCommission = 0;
  let unpaidCount = 0;
  let estornosAposPagamentoCount = 0;
  for (const influencer of matching) {
    const { monthCommission, isPaid, estornoAposPagamento } = commissionOf(influencer);
    totalMonthCommission += monthCommission;
    // Quem não tem nada a receber no mês não está "pendente": não há o que pagar.
    if (monthCommission > 0 && !isPaid) unpaidCount += 1;
    if (estornoAposPagamento) estornosAposPagamentoCount += 1;
  }

  return { rows, totalMonthCommission, unpaidCount, estornosAposPagamentoCount, pagina };
}

/** Influenciador com o cupom, para a tela de edição do admin. */
export async function getInfluencerWithCoupon(id: string) {
  return prisma.influencer.findUnique({ where: { id }, include: { coupon: true } });
}

/** Listagem da aba Influenciadores do menu Usuários, com filtro por status ("todos" lista tudo). */
export async function getInfluencersForUsersList(filtro: "todos" | InfluencerStatus) {
  return prisma.influencer.findMany({
    where: filtro === "todos" ? {} : { status: filtro },
    orderBy: [{ status: "asc" }, { name: "asc" }],
    include: { coupon: { select: { code: true } } },
  });
}

/** Inscrições aguardando aprovação, mais antigas primeiro. */
export async function getPendingInfluencers() {
  return prisma.influencer.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
  });
}

/** Um influenciador pelo id, sem relações, para a tela de aprovação. */
export async function getInfluencerById(id: string) {
  return prisma.influencer.findUnique({ where: { id } });
}

/** Catálogo e links UTM do influenciador, com a contagem de cliques, para /dashboard/links. */
export async function getInfluencerLinksData(influencerId: string) {
  const [products, links] = await Promise.all([
    prisma.product.findMany({ orderBy: { title: "asc" } }),
    prisma.utmLink.findMany({
      where: { influencerId },
      orderBy: { createdAt: "desc" },
      include: { product: true, _count: { select: { clickEvents: true } } },
    }),
  ]);
  return { products, links };
}

/** Só o hash de senha, para a tela Senha decidir entre criar e trocar. */
export async function getInfluencerPasswordInfo(influencerId: string) {
  return prisma.influencer.findUniqueOrThrow({
    where: { id: influencerId },
    select: { passwordHash: true },
  });
}
