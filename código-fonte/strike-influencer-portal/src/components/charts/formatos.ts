/**
 * Formatos de número dos gráficos. Os gráficos com interação são componentes
 * de cliente, que não recebem funções do servidor; por isso recebem o NOME do
 * formato e formatam aqui.
 */
export type Formato = "brl" | "numero";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brlCompacto = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const numeroCompacto = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

/** Valor completo: tooltip, tabela, rótulo direto. */
export function formatar(formato: Formato, valor: number): string {
  return formato === "brl" ? brl.format(valor) : numero.format(valor);
}

/** Valor curto para os eixos: "R$ 20 mil", "1,2 mil". */
export function formatarCompacto(formato: Formato, valor: number): string {
  if (valor === 0) return formato === "brl" ? "R$ 0" : "0";
  return formato === "brl" ? brlCompacto.format(valor) : numeroCompacto.format(valor);
}

/**
 * Teto "redondo" para o eixo (1, 2, 2,5, 5 ou 10 × potência de 10), para as
 * linhas de grade caírem em números limpos.
 */
export function tetoRedondo(valor: number): number {
  if (!(valor > 0)) return 1;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  const fracao = valor / potencia;
  const passo = fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 2.5 ? 2.5 : fracao <= 5 ? 5 : 10;
  return passo * potencia;
}
