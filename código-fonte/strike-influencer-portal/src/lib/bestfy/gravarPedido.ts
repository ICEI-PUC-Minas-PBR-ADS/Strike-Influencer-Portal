import "server-only";
import { prisma } from "@/lib/prisma";
import { mapBestfyAviso, statusDoAviso } from "@/lib/bestfy/mapAviso";
import { ehAguardandoPagamento, statusBestfyConhecido } from "@/lib/orders/orderStatus";
import { persistOrder } from "@/lib/orders/persistOrder";

/**
 * Transforma um aviso da Bestfy em pedido (Order), pela mesma persistência dos
 * pedidos da Yampi: cupom → influenciador, status, estorno após pagamento e
 * itens. O aviso já deve estar gravado em BestfyEvento (a data do pedido sai
 * do primeiro aviso da transação).
 */
export async function gravarPedidoDaBestfy(
  aviso: Record<string, unknown>,
  transactionId: string,
): Promise<"gravado" | "ignorado"> {
  const status = statusDoAviso(aviso);
  if (status && !statusBestfyConhecido(status)) {
    console.warn(`Status da Bestfy desconhecido (tratado como aguardando pagamento): ${status}`);
  }

  const primeiroAviso = await prisma.bestfyEvento.findFirst({
    where: { transactionId },
    orderBy: { recebidoEm: "asc" },
    select: { recebidoEm: true },
  });
  const pedido = mapBestfyAviso(aviso, primeiroAviso?.recebidoEm ?? new Date());
  if (!pedido) return "ignorado";

  // Aviso de espera (PENDING, AUTHORIZED...) só cria o pedido, nunca atualiza:
  // no cartão a Bestfy manda AUTHORIZED e PAID com milissegundos de diferença,
  // e o de espera não pode desfazer um pagamento (ou estorno) já gravado.
  const gravou = await persistOrder(pedido, { somenteSeNovo: ehAguardandoPagamento(pedido.status) });
  return gravou ? "gravado" : "ignorado";
}
