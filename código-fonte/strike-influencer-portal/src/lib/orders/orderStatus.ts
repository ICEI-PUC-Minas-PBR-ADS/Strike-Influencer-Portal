/**
 * ÚNICA fonte da regra "este pedido conta como venda?". Vendas, comissão, ROI,
 * retorno por envio e análises usam esta lista (direto ou por countsAsRevenue);
 * nenhum outro arquivo deve repetir nomes de status (há teste garantindo).
 *
 * Confirmados nos pedidos reais da Strike: paid, on_carriage, invoiced,
 * delivered, handling_products e ready_for_shipping são venda concluída;
 * cancelled, refused e waiting_payment não são.
 *
 * Acrescentados por precaução (06/10/2026), para estorno e chargeback nunca
 * gerarem comissão: grafia americana "canceled", "refunded", "chargeback",
 * "chargedback" e "payment_cancelled". A Yampi não publica a lista completa de
 * aliases; conferir os reais da loja com GET /{alias}/checkout/statuses quando
 * houver credencial e ajustar AQUI.
 *
 * Lista de exclusão (não de inclusão) de propósito: um status novo e
 * desconhecido continua contando, como a maioria dos status de andamento.
 * Reembolso PARCIAL não entra: o pedido ainda gerou venda (decisão do grupo).
 */
export const EXCLUDED_FROM_REVENUE_STATUSES: string[] = [
  "waiting_payment",
  "cancelled",
  "canceled",
  "payment_cancelled",
  "refused",
  "refunded",
  "chargeback",
  "chargedback",
];

/**
 * Forma gravada no banco: minúsculas e sem espaços, para o filtro do Prisma
 * (`notIn`, que diferencia maiúsculas) bater com a lista acima.
 */
export function normalizarStatus(status: string): string {
  return status.trim().toLowerCase();
}

export function countsAsRevenue(status: string): boolean {
  return !EXCLUDED_FROM_REVENUE_STATUSES.includes(normalizarStatus(status));
}

/**
 * Status da Bestfy → vocabulário interno (o mesmo dos pedidos da Yampi), para
 * as vendas das duas lojas passarem pelas mesmas regras de venda e comissão.
 *
 * Confirmados em avisos reais da Strike (28/10/2026): PENDING (Pix gerado),
 * PAID e REFUNDED. Os demais seguem nomes usuais de gateway e entram por
 * precaução; conferir quando aparecerem nos avisos (tabela BestfyEvento) e
 * ajustar AQUI.
 *
 * Ao contrário da Yampi, a regra da Bestfy é de INCLUSÃO: só pagamento
 * confirmado vira venda. Status desconhecido vira "aguardando pagamento" (não
 * conta) e o webhook registra um aviso no log — comissão nunca nasce de um
 * pagamento que não foi confirmado.
 */
const STATUS_DA_BESTFY: Record<string, string> = {
  paid: "paid",
  approved: "paid",
  // Reembolso parcial: o pedido ainda gerou venda (mesma decisão da Yampi).
  partially_refunded: "paid",
  refunded: "refunded",
  chargeback: "chargeback",
  chargedback: "chargeback",
  charged_back: "chargeback",
  // Contestação aberta: o dinheiro fica retido, então não conta até resolver.
  in_protest: "chargeback",
  canceled: "canceled",
  cancelled: "canceled",
  expired: "canceled",
  refused: "refused",
  failed: "refused",
  declined: "refused",
  pending: "waiting_payment",
  waiting_payment: "waiting_payment",
  processing: "waiting_payment",
  authorized: "waiting_payment",
};

export function statusBestfyConhecido(status: string): boolean {
  return Object.hasOwn(STATUS_DA_BESTFY, normalizarStatus(status));
}

export function statusDaBestfy(status: string): string {
  return statusBestfyConhecido(status) ? STATUS_DA_BESTFY[normalizarStatus(status)] : "waiting_payment";
}

/** Pagamento ainda não confirmado (Pix gerado, boleto em aberto...). */
export function ehAguardandoPagamento(status: string): boolean {
  return normalizarStatus(status) === "waiting_payment";
}

/**
 * Data a gravar em Order.reversedAt quando o pedido muda de status.
 *
 * - Deixou de contar (pago → cancelado/estornado): marca agora, ou mantém a
 *   marca anterior se já existia.
 * - Voltou a contar: limpa a marca.
 * - Pedido novo (sem status anterior): nunca é estorno, mesmo que já chegue
 *   cancelado — nunca contou como venda, então nunca gerou comissão.
 * - Continua sem contar: mantém o que havia.
 */
export function calcularMarcaDeEstorno(
  statusAnterior: string | null,
  statusNovo: string,
  marcaAtual: Date | null,
  agora: Date,
): Date | null {
  if (statusAnterior === null) return null;
  const contava = countsAsRevenue(statusAnterior);
  const conta = countsAsRevenue(statusNovo);
  if (conta) return null;
  if (contava) return marcaAtual ?? agora;
  return marcaAtual;
}

/**
 * Estorno depois do pagamento: o pedido deixou de contar DEPOIS que a comissão
 * do mês dele foi marcada como paga. O histórico não é reescrito; a tela de
 * comissões só sinaliza o caso para a equipe decidir (ver ESTADO.md).
 */
export function ehEstornoAposPagamento(
  reversedAt: Date | null,
  pagamento: { paid: boolean; paidAt: Date | null } | null | undefined,
): boolean {
  if (!reversedAt || !pagamento?.paid || !pagamento.paidAt) return false;
  return reversedAt.getTime() > pagamento.paidAt.getTime();
}

/** Confirmed against Strike's real order status distribution. */
const STATUS_LABELS_PT: Record<string, string> = {
  paid: "Pago",
  on_carriage: "Em transporte",
  invoiced: "Faturado",
  delivered: "Entregue",
  handling_products: "Preparando",
  ready_for_shipping: "Pronto para envio",
  cancelled: "Cancelado",
  canceled: "Cancelado",
  payment_cancelled: "Pagamento cancelado",
  refused: "Recusado",
  waiting_payment: "Aguardando pagamento",
  refunded: "Estornado",
  chargeback: "Chargeback",
  chargedback: "Chargeback",
};

export function statusLabelPt(status: string): string {
  return STATUS_LABELS_PT[normalizarStatus(status)] ?? status;
}
