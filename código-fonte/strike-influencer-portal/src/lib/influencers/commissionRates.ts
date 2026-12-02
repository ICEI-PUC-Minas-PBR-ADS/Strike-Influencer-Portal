import "server-only";
import { prisma } from "@/lib/prisma";
import { sumOrdersByCoupon } from "@/lib/orders/aggregates";
import {
  calculateCommission,
  type LinhaDeTaxa,
  mesDe,
  mesesDoIntervalo,
  taxaNoMes,
} from "@/lib/influencers/commission";

/** Mês depois de qualquer mês real: "todas as linhas", sem limite de vigência. */
export const TODOS_OS_MESES = "9999-12";

/**
 * Linhas de taxa de comissão dos influenciadores com mês até `ateMes`
 * (inclusive), agrupadas por influenciador. Quem nunca teve taxa própria não
 * aparece no mapa (vale a padrão).
 */
export async function buscarTaxas(
  influencerIds: string[],
  ateMes: string = TODOS_OS_MESES,
): Promise<Map<string, LinhaDeTaxa[]>> {
  if (influencerIds.length === 0) return new Map();
  const linhas: { influencerId: string; month: string; rateBasisPoints: number }[] =
    await prisma.influencerCommissionRate.findMany({
      where: { influencerId: { in: influencerIds }, month: { lte: ateMes } },
      select: { influencerId: true, month: true, rateBasisPoints: true },
    });
  const porInfluenciador = new Map<string, LinhaDeTaxa[]>();
  for (const linha of linhas) {
    const lista = porInfluenciador.get(linha.influencerId) ?? [];
    lista.push({ month: linha.month, rateBasisPoints: linha.rateBasisPoints });
    porInfluenciador.set(linha.influencerId, lista);
  }
  return porInfluenciador;
}

/**
 * Comissão de cada influenciador em [start, end), com a taxa de cada mês.
 * `produtosPorCupom` é o valor de produtos do período inteiro, já somado por
 * quem chama. Quem tem a mesma taxa em todos os meses do período (o caso comum)
 * é uma conta só; só quem mudou de taxa no meio do período ganha somas mês a
 * mês, numa consulta por mês apenas para esses cupons.
 */
export async function comissoesNoPeriodo(
  influenciadores: { id: string; couponId: string | null }[],
  start: Date,
  end: Date,
  produtosPorCupom: Map<string, number>,
  taxasJaBuscadas?: Map<string, LinhaDeTaxa[]>,
): Promise<Map<string, number>> {
  const meses = mesesDoIntervalo(start, end);
  const ultimoMes = meses.length > 0 ? meses[meses.length - 1].key : mesDe(start);
  const taxas = taxasJaBuscadas ?? (await buscarTaxas(influenciadores.map((i) => i.id), ultimoMes));

  const resultado = new Map<string, number>();
  const comMudanca: { id: string; couponId: string; linhas: LinhaDeTaxa[] }[] = [];

  for (const influenciador of influenciadores) {
    if (!influenciador.couponId) {
      resultado.set(influenciador.id, 0);
      continue;
    }
    const linhas = taxas.get(influenciador.id) ?? [];
    const taxasDosMeses = [...new Set(meses.map((mes) => taxaNoMes(linhas, mes.key)))];
    if (taxasDosMeses.length <= 1) {
      const taxa = taxasDosMeses[0] ?? taxaNoMes(linhas, ultimoMes);
      resultado.set(
        influenciador.id,
        calculateCommission(produtosPorCupom.get(influenciador.couponId) ?? 0, taxa),
      );
    } else {
      comMudanca.push({ id: influenciador.id, couponId: influenciador.couponId, linhas });
    }
  }

  if (comMudanca.length > 0) {
    const cupons = comMudanca.map((c) => c.couponId);
    const somasPorMes = await Promise.all(meses.map((mes) => sumOrdersByCoupon(cupons, mes.start, mes.end)));
    for (const { id, couponId, linhas } of comMudanca) {
      const centavos = meses.reduce((soma, mes, i) => {
        const produtos = somasPorMes[i].get(couponId)?.productValue ?? 0;
        return soma + Math.round(calculateCommission(produtos, taxaNoMes(linhas, mes.key)) * 100);
      }, 0);
      resultado.set(id, centavos / 100);
    }
  }

  return resultado;
}

/**
 * Comissão de um influenciador para a tela de edição do admin: a taxa que vale
 * no mês atual (e desde quando, se for própria) e o histórico de mudanças.
 */
export async function getComissaoDoInfluenciador(influencerId: string, mesAtual: string) {
  const linhas = (await buscarTaxas([influencerId])).get(influencerId) ?? [];
  const historico = [...linhas].sort((a, b) => b.month.localeCompare(a.month));
  const vigente = historico.find((linha) => linha.month <= mesAtual) ?? null;
  return {
    taxaAtual: taxaNoMes(linhas, mesAtual),
    desde: vigente?.month ?? null,
    historico,
  };
}
