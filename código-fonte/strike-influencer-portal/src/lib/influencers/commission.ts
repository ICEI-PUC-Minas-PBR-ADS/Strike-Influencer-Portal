import { formatDateKeyBrazil, getMonthRangeBrazil } from "@/lib/dates/dateRanges";
import { vigenteEm } from "@/lib/goals/goals";

/**
 * Regra de comissão da Strike: um percentual do valor dos PRODUTOS da venda —
 * sem frete, impostos nem juros de parcelamento. Vem de Order.valueProducts
 * (o value_products da Yampi, a soma dos itens na Bestfy), não de valueTotal.
 *
 * A taxa padrão é 5%. A equipe pode dar outra taxa a um influenciador
 * (InfluencerCommissionRate), com vigência por mês como as metas: vale do mês
 * em que foi salva em diante, e os meses anteriores mantêm a taxa que tinham.
 */
export const COMMISSION_RATE = 0.05;

/** A taxa padrão em pontos-base (5% = 500), para a conta ser feita em inteiros. */
const RATE_BASIS_POINTS = Math.round(COMMISSION_RATE * 10_000);
export const TAXA_PADRAO_PONTOS_BASE = RATE_BASIS_POINTS;

/** Maior taxa aceita no formulário: 100% (10.000 pontos-base). */
export const TAXA_MAXIMA_PONTOS_BASE = 10_000;

/** Uma linha de taxa guardada para um influenciador. */
export interface LinhaDeTaxa {
  month: string;
  rateBasisPoints: number;
}

/** Taxa (em pontos-base) que vale para o influenciador em `month`: a linha vigente ou a padrão. */
export function taxaNoMes(linhas: readonly LinhaDeTaxa[], month: string): number {
  return vigenteEm(linhas, month)?.rateBasisPoints ?? RATE_BASIS_POINTS;
}

/** "5%", "7,5%", "12,25%": a taxa em pontos-base escrita como percentual. */
export function formatarTaxa(pontosBase: number): string {
  return `${(pontosBase / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

/** Mês ("AAAA-MM") de um instante, no fuso de Brasília. */
export function mesDe(data: Date): string {
  return formatDateKeyBrazil(data).slice(0, 7);
}

/**
 * Pedaços de [start, end) separados por mês (no fuso de Brasília), cada um com
 * a chave do mês. Serve para aplicar a taxa de cada mês num período que cruza
 * meses (semana na virada, trimestre, ano).
 */
export function mesesDoIntervalo(start: Date, end: Date): { key: string; start: Date; end: Date }[] {
  const pedacos: { key: string; start: Date; end: Date }[] = [];
  if (start.getTime() >= end.getTime()) return pedacos;
  let key = mesDe(start);
  let mes = getMonthRangeBrazil(key);
  while (mes.start.getTime() < end.getTime()) {
    pedacos.push({
      key,
      start: new Date(Math.max(mes.start.getTime(), start.getTime())),
      end: new Date(Math.min(mes.end.getTime(), end.getTime())),
    });
    key = mesDe(mes.end);
    mes = getMonthRangeBrazil(key);
  }
  return pedacos;
}

/**
 * Comissão em reais, arredondada ao centavo (meio centavo sobe), na taxa dada
 * em pontos-base (a padrão, se omitida). A conta é
 * feita em centavos inteiros para o resultado não depender do ruído do ponto
 * flutuante: 699,30 × 5% = 34,965 dava ora 34,96, ora 34,97 conforme a soma
 * de origem (AR-05).
 */
export function calculateCommission(totalProductValue: number, pontosBase: number = RATE_BASIS_POINTS): number {
  const cents = Math.round(totalProductValue * 100);
  return Math.round((cents * pontosBase) / 10_000) / 100;
}

/**
 * Valor em centavos (inteiro), lido do texto decimal quando possível para não
 * herdar erro de ponto flutuante: o Decimal do Prisma vira "123.45" em
 * toString(). Arredonda a terceira casa para cima a partir de 5 (0,125 → 13
 * centavos). Usado nos cálculos novos de dinheiro (estorno após pagamento).
 */
export function paraCentavos(valor: number | string | { toString(): string }): number {
  const texto = typeof valor === "number" ? valor.toFixed(6) : String(valor).trim();
  const partes = /^(-?)(\d+)(?:\.(\d+))?$/.exec(texto);
  if (!partes) {
    const numero = Number(texto);
    if (!Number.isFinite(numero)) throw new Error(`Valor monetário inválido: ${texto}`);
    return Math.round(numero * 100);
  }
  const [, sinal, inteiros, decimais = ""] = partes;
  const casas = (decimais + "000").slice(0, 3);
  const semArredondar = Number(inteiros) * 100 + Number(casas.slice(0, 2));
  const centavos = semArredondar + (Number(casas[2]) >= 5 ? 1 : 0);
  return sinal === "-" ? -centavos : centavos;
}

/**
 * Comissão em centavos inteiros sobre um valor de produtos em centavos, com a
 * mesma regra e o mesmo arredondamento de calculateCommission (taxa em
 * pontos-base, meio centavo sobe), sem voltar para reais no meio da conta.
 */
export function comissaoEmCentavos(valorProdutosCentavos: number, pontosBase: number = RATE_BASIS_POINTS): number {
  return Math.round((valorProdutosCentavos * pontosBase) / 10_000);
}

/**
 * Percentual digitado no formulário ("7,5", "7.5", "7,5 %") → pontos-base
 * (750). Aceita de 0 a 100, com até duas casas; qualquer outra coisa é null.
 */
export function percentualParaPontosBase(texto: string): number | null {
  const limpo = texto.trim().replace(/%$/, "").trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(limpo)) return null;
  const pontos = Math.round(Number(limpo) * 100);
  return pontos <= TAXA_MAXIMA_PONTOS_BASE ? pontos : null;
}
