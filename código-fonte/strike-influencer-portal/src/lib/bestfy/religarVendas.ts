import "server-only";
import { prisma } from "@/lib/prisma";
import { cupomDoAviso, PREFIXO_PEDIDO_BESTFY } from "@/lib/bestfy/mapAviso";
import { pedidosComCodigo } from "@/lib/checkout/cupomBestfy";

/**
 * Liga ao cupom as vendas da Bestfy que chegaram com esse código antes de ele
 * existir no portal (ex.: o influenciador divulgou o cupom antes da aprovação).
 * Só mexe em pedidos da Bestfy ainda sem dono; devolve quantos ligou.
 */
export async function religarVendasDaBestfy(cupom: { id: string; code: string }): Promise<number> {
  const semDono: { id: string; yampiOrderId: string }[] = await prisma.order.findMany({
    where: { couponId: null, yampiOrderId: { startsWith: PREFIXO_PEDIDO_BESTFY } },
    select: { id: true, yampiOrderId: true },
  });
  if (semDono.length === 0) return 0;

  const pedidos = semDono.map((pedido) => ({
    id: pedido.id,
    transactionId: pedido.yampiOrderId.slice(PREFIXO_PEDIDO_BESTFY.length),
  }));
  const avisos: { transactionId: string | null; payload: unknown }[] = await prisma.bestfyEvento.findMany({
    where: { transactionId: { in: pedidos.map((p) => p.transactionId) } },
    select: { transactionId: true, payload: true },
  });

  const codigoPorTransacao = new Map<string, string>();
  for (const aviso of avisos) {
    const payload = aviso.payload;
    if (!aviso.transactionId || typeof payload !== "object" || payload === null || Array.isArray(payload)) continue;
    const codigo = cupomDoAviso(payload as Record<string, unknown>);
    if (codigo) codigoPorTransacao.set(aviso.transactionId, codigo);
  }

  const ids = pedidosComCodigo(pedidos, codigoPorTransacao, cupom.code);
  if (ids.length === 0) return 0;
  await prisma.order.updateMany({ where: { id: { in: ids } }, data: { couponId: cupom.id } });
  return ids.length;
}
