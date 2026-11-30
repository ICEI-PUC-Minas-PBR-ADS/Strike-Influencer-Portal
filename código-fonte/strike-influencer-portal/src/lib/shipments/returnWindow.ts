import { addDays, startOfDayBrazil } from "@/lib/dates/dateRanges";

/** Janela [start, end) em que os pedidos contam como retorno de um envio. */
export interface ReturnWindow {
  start: Date;
  end: Date;
}

/**
 * Janela de retorno de um envio (AR-05, função pura): do início do dia do
 * envio (horário de Brasília) até `windowDays` dias depois, fim exclusivo.
 * Um pedido feito à meia-noite do último dia já fica de fora.
 */
export function computeReturnWindow(shippedAt: Date, windowDays: number): ReturnWindow {
  const start = startOfDayBrazil(shippedAt);
  return { start, end: addDays(start, windowDays) };
}

export interface OrderForReturn {
  orderedAt: Date;
  valueTotal: { toString(): string } | number;
  influencerId: string | null;
}

/**
 * Receita e quantidade dos pedidos de um influenciador dentro da janela.
 * Base da receita = total do pedido (mesma das "Vendas" de Análises). Quem
 * chama já filtrou os status que não contam como venda.
 */
export function sumOrdersInWindow(
  orders: OrderForReturn[],
  influencerId: string,
  window: ReturnWindow,
): { revenue: number; orderCount: number } {
  let revenue = 0;
  let orderCount = 0;
  for (const order of orders) {
    if (order.influencerId !== influencerId) continue;
    if (order.orderedAt < window.start || order.orderedAt >= window.end) continue;
    revenue += Number(order.valueTotal);
    orderCount += 1;
  }
  return { revenue, orderCount };
}
