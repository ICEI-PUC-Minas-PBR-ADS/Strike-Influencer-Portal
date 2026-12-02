import "server-only";
import { prisma } from "@/lib/prisma";
import { EXCLUDED_FROM_REVENUE_STATUSES } from "@/lib/orders/orderStatus";
import {
  formatDateKeyBrazil,
  getCurrentMonthKeyBrazil,
  getMonthRangeBrazil,
  getPreviousPeriodKeyBrazil,
  getRecentMonthOptionsBrazil,
} from "@/lib/dates/dateRanges";
import {
  getInfluencerFullMetricsForPeriod,
  getProgramRevenueForPeriod,
  getReversalsForPeriod,
  type InfluencerFullMetrics,
} from "@/lib/analytics/analytics";
import { comparableRange, pontosDeAtencao, shortPeriodTick } from "@/lib/analytics/insights";
import { getGoalRowsForMonth } from "@/lib/goals/queries";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { getAdminInfluencerRows } from "@/lib/influencers/queries";
import { acumuladoPorDia, diasNoMes, montarAcoes, resumirMetas } from "@/lib/admin/panoramaRegras";
import { getUltimoConteudoDosAtivos } from "@/lib/merito/queries";
import { DIAS_SEM_CONTEUDO, nivelDaCarga, quemEstaParado } from "@/lib/merito/regras";

const MESES_DA_TENDENCIA = 6;
const TAMANHO_DO_RANKING = 5;

const nomeDoMes = (monthKey: string) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "America/Sao_Paulo" }).format(
    new Date(`${monthKey}-15T12:00:00-03:00`),
  );

/** Vendas com cupom que contam como receita, uma por pedido, com o dia no fuso de Brasília. */
async function vendasPorDia(start: Date, end: Date) {
  const pedidos = await prisma.order.findMany({
    where: {
      couponId: { not: null },
      status: { notIn: EXCLUDED_FROM_REVENUE_STATUSES },
      orderedAt: { gte: start, lt: end },
    },
    select: { orderedAt: true, valueTotal: true },
  });
  return pedidos.map((p) => ({ dia: formatDateKeyBrazil(p.orderedAt), valor: Number(p.valueTotal) }));
}

function somar(linhas: InfluencerFullMetrics[]) {
  return linhas.reduce(
    (acc, r) => ({
      revenue: acc.revenue + r.revenue,
      orderCount: acc.orderCount + r.orderCount,
      commission: acc.commission + r.commission,
    }),
    { revenue: 0, orderCount: 0, commission: 0 },
  );
}

/**
 * Tudo que o Panorama mostra, sempre do mês corrente, comparado com o mesmo
 * ponto do mês anterior (dia 17 contra dia 17). Reaproveita as mesmas contas
 * das Análises, Metas e Influenciadores, então os números batem entre as telas.
 */
export async function getPanoramaData(agora: Date = new Date()) {
  const mes = getCurrentMonthKeyBrazil();
  const atual = getMonthRangeBrazil(mes);
  const mesAnterior = getPreviousPeriodKeyBrazil("month", mes);
  const anterior = getMonthRangeBrazil(mesAnterior);
  const comparavel = comparableRange(atual, anterior, agora);
  const hoje = Number(formatDateKeyBrazil(agora).slice(8, 10));
  const mesesDaTendencia = [...getRecentMonthOptionsBrazil(MESES_DA_TENDENCIA)].reverse();

  const [linhas, linhasAntes, metas, contadores, estornos, vendasDiarias, comissoesDoAnterior, tendencia, ultimosConteudos] =
    await Promise.all([
      getInfluencerFullMetricsForPeriod(atual.start, atual.end),
      getInfluencerFullMetricsForPeriod(comparavel.start, comparavel.end),
      getGoalRowsForMonth(mes),
      getAdminNavCounts(),
      getReversalsForPeriod(atual.start, atual.end),
      vendasPorDia(anterior.start, atual.end),
      getAdminInfluencerRows(mesAnterior),
      Promise.all(
        mesesDaTendencia.map(async (opcao, i) => {
          const intervalo = getMonthRangeBrazil(opcao.key);
          const value = await getProgramRevenueForPeriod(intervalo.start, intervalo.end);
          const parcial = i === mesesDaTendencia.length - 1;
          return {
            key: opcao.key,
            tick: shortPeriodTick("month", opcao.key),
            label: `${opcao.label}${parcial ? " (até hoje)" : ""}`,
            value,
          };
        }),
      ),
      getUltimoConteudoDosAtivos(),
    ]);

  const totais = somar(linhas);
  const totaisAntes = somar(linhasAntes);
  const ticketMedio = totais.orderCount > 0 ? totais.revenue / totais.orderCount : 0;
  const ticketMedioAntes = totaisAntes.orderCount > 0 ? totaisAntes.revenue / totaisAntes.orderCount : 0;
  const ativos = new Set(linhas.filter((r) => r.status === "ACTIVE").map((r) => r.influencerId));
  const vendendo = linhas.filter((r) => ativos.has(r.influencerId) && r.orderCount > 0).length;
  const vendendoAntes = linhasAntes.filter((r) => ativos.has(r.influencerId) && r.orderCount > 0).length;

  const vendasAntes = new Map(linhasAntes.map((r) => [r.influencerId, { revenue: r.revenue }]));
  const pontos = pontosDeAtencao(linhas, vendasAntes, {
    conteudosAguardando: contadores.pendingContent,
    contatosVencidos: contadores.prospectFollowUpsDue,
    estornos,
    periodoEncerrado: false,
  });
  const resumoDeMetas = resumirMetas(metas.rows);
  const acoes = montarAcoes({
    inscricoesPendentes: contadores.pendingInfluencers,
    conteudosPendentes: contadores.pendingContent,
    contatosVencidos: contadores.prospectFollowUpsDue,
    comissoesSemPagamento: {
      quantidade: comissoesDoAnterior.unpaidCount,
      mesRotulo: nomeDoMes(mesAnterior),
      mesKey: mesAnterior,
    },
    resumoDeMetas,
    pontos,
    semConteudo: { nomes: quemEstaParado(ultimosConteudos, agora), dias: DIAS_SEM_CONTEUDO },
  });

  const ranking = linhas
    .filter((r) => r.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, TAMANHO_DO_RANKING);

  // Carga de conteúdo do mês (a mesma barra que o influenciador vê em Conquistas).
  const rankingDeCarga = linhas
    .filter((r) => r.status === "ACTIVE" && r.contentPoints > 0)
    .sort((a, b) => b.contentPoints - a.contentPoints || a.name.localeCompare(b.name))
    .slice(0, TAMANHO_DO_RANKING)
    .map((r) => ({
      influencerId: r.influencerId,
      name: r.name,
      pontos: r.contentPoints,
      conteudos: r.contentCount,
      nivel: nivelDaCarga(r.contentPoints).atual.nome,
    }));

  return {
    mes,
    nomeDoMes: nomeDoMes(mes),
    nomeDoMesAnterior: nomeDoMes(mesAnterior),
    hoje,
    diasNoMes: diasNoMes(mes),
    totais,
    totaisAntes,
    ticketMedio,
    ticketMedioAntes,
    ativos: ativos.size,
    vendendo,
    vendendoAntes,
    acumulado: {
      atual: acumuladoPorDia(vendasDiarias, mes, hoje),
      anterior: acumuladoPorDia(vendasDiarias, mesAnterior, diasNoMes(mesAnterior)),
    },
    resumoDeMetas,
    acoes,
    ranking,
    rankingDeCarga,
    tendencia,
    contadores,
  };
}
