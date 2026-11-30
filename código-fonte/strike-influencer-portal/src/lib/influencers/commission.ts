/**
 * Regra de comissão da Strike: 5% do valor dos PRODUTOS da venda — sem frete,
 * impostos nem juros de parcelamento. Vem de Order.valueProducts (o
 * value_products da Yampi), não de valueTotal.
 */
export const COMMISSION_RATE = 0.05;

/** A taxa em pontos-base (5% = 500), para a conta ser feita em inteiros. */
const RATE_BASIS_POINTS = Math.round(COMMISSION_RATE * 10_000);

/**
 * Comissão em reais, arredondada ao centavo (meio centavo sobe). A conta é
 * feita em centavos inteiros para o resultado não depender do ruído do ponto
 * flutuante: 699,30 × 5% = 34,965 dava ora 34,96, ora 34,97 conforme a soma
 * de origem (AR-05).
 */
export function calculateCommission(totalProductValue: number): number {
  const cents = Math.round(totalProductValue * 100);
  return Math.round((cents * RATE_BASIS_POINTS) / 10_000) / 100;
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
 * mesma regra e o mesmo arredondamento de calculateCommission (5%, meio
 * centavo sobe), sem voltar para reais no meio da conta.
 */
export function comissaoEmCentavos(valorProdutosCentavos: number): number {
  return Math.round((valorProdutosCentavos * RATE_BASIS_POINTS) / 10_000);
}
