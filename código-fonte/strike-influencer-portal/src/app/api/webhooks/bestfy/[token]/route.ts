import { timingSafeEqual } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buscarTransacaoBestfy } from "@/lib/bestfy/client";
import { gravarPedidoDaBestfy } from "@/lib/bestfy/gravarPedido";
import { semDadosPessoais } from "@/lib/bestfy/mapAviso";

/**
 * Webhook da Bestfy. A Bestfy não assina os avisos, então a URL leva um token
 * secreto (BESTFY_WEBHOOK_TOKEN) e, se BESTFY_COMPANY_ID estiver definido, o
 * companyId do aviso precisa bater. Cada aviso é gravado em BestfyEvento (sem
 * os dados pessoais do cliente) e vira pedido pela mesma persistência da
 * Yampi: o cupom do aviso liga a venda ao influenciador.
 *
 * A Bestfy espera 2xx em até 5 segundos e não reenvia. Por isso uma falha ao
 * gravar o pedido fica registrada no próprio aviso (campo `erro`) e a resposta
 * continua 200: o aviso guardado permite reprocessar à mão.
 */
function tokenConfere(recebido: string): boolean {
  const esperado = process.env.BESTFY_WEBHOOK_TOKEN;
  if (!esperado) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.length > 0 ? valor.slice(0, 200) : null;
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  if (!process.env.BESTFY_WEBHOOK_TOKEN) {
    return NextResponse.json({ error: "Webhook da Bestfy não configurado" }, { status: 503 });
  }
  const { token } = await params;
  if (!tokenConfere(token)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const corpo: unknown = await request.json().catch(() => null);
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) {
    return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
  }
  const dados = corpo as Record<string, unknown>;

  const empresa = process.env.BESTFY_COMPANY_ID;
  if (empresa && texto(dados.companyId) !== empresa) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const transactionId = texto(dados.transactionId);
  const evento =
    texto(dados.event) ??
    texto(dados.type) ??
    ("trackingStatus" in dados ? "TRANSACTION_TRACKING_STATUS_CHANGED" : "TRANSACTION_CREATED_OR_UPDATED");

  const registro = await prisma.bestfyEvento.create({
    data: {
      evento,
      transactionId,
      status: texto(dados.status) ?? texto(dados.transactionStatus),
      payload: semDadosPessoais(dados) as object,
    },
    select: { id: true },
  });

  if (!transactionId) {
    return NextResponse.json({ ok: true });
  }

  let pedido: "gravado" | "ignorado" | "erro";
  try {
    pedido = await gravarPedidoDaBestfy(dados, transactionId);
  } catch (erro) {
    pedido = "erro";
    console.error(`Falha ao gravar o pedido da transação ${transactionId} da Bestfy:`, erro);
    await prisma.bestfyEvento
      .update({ where: { id: registro.id }, data: { erro: `pedido: ${String(erro)}`.slice(0, 500) } })
      .catch(() => {});
  }

  // A venda completa na API é opcional (o aviso já traz cupom, valores e itens):
  // só é buscada, depois da resposta, quando a chave está configurada.
  if (process.env.BESTFY_API_KEY) {
    after(async () => {
      try {
        const transacao = await buscarTransacaoBestfy(transactionId);
        const limpa =
          typeof transacao === "object" && transacao !== null && !Array.isArray(transacao)
            ? semDadosPessoais(transacao as Record<string, unknown>)
            : {};
        await prisma.bestfyEvento.update({
          where: { id: registro.id },
          data: { transacao: limpa as object },
        });
      } catch (erro) {
        await prisma.bestfyEvento
          .update({ where: { id: registro.id }, data: { erro: `api: ${String(erro)}`.slice(0, 500) } })
          .catch(() => {});
      }
    });
  }

  return NextResponse.json({ ok: true, pedido });
}
