import "server-only";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import type { SessaoAdmin } from "@/lib/auth/dal";
import { hashPassword } from "@/lib/auth/password";
import { issueAndSendMagicLink } from "@/lib/auth/magicLink";
import { BusinessRuleError } from "@/lib/errors";
import { demoCouponData, type DemoCouponInput } from "@/lib/demo/demoMode";
import { getCheckoutProvider } from "@/lib/checkout/provider";
import { couponRecord } from "@/lib/checkout/coupons";
import { backfillOrders } from "@/lib/checkout/backfillOrders";
import { encontrarCupomPorCodigo } from "@/lib/checkout/codigoCupom";
import { cupomBestfyData, type CupomBestfyInput } from "@/lib/checkout/cupomBestfy";
import { religarVendasDaBestfy } from "@/lib/bestfy/religarVendas";

/**
 * Serviços das mutações de influenciador (AR-02): a rota valida a entrada e
 * chama aqui; a regra mora aqui e lança erros tipados (AR-03).
 *
 * "ja-decidido" cobre o duplo clique e o refresh do POST: aprovar (ou
 * recusar) de novo alguém que já saiu de PENDING não é erro, é a mesma
 * decisão repetida — a tela recebe o mesmo aviso de sucesso e nada duplica.
 */
export type ResultadoAprovacao =
  | { resultado: "aprovado"; emailFalhou: boolean }
  | { resultado: "ja-decidido" };

/**
 * Quem se inscreve pelo site (/inscricao) também entra na Prospecção como
 * candidato ligado ao influenciador. Aprovar fecha o candidato e recusar o
 * descarta, assim o funil mostra o resultado da análise. Melhor esforço: a
 * decisão sobre o influenciador nunca falha por causa da Prospecção.
 */
async function moverCandidatoDaInscricao(influencerId: string, stage: "CLOSED" | "DISCARDED") {
  try {
    await prisma.prospect.updateMany({
      where: { influencerId, stage: { not: stage } },
      data: { stage, stageChangedAt: new Date() },
    });
  } catch (erro) {
    console.error("Não foi possível atualizar o candidato da inscrição na Prospecção:", erro);
  }
}

/** Aprovação em modo demonstração: cupom digitado à mão + senha inicial. */
export async function aprovarInfluenciadorDemo(opcoes: {
  id: string;
  cupom: DemoCouponInput;
  senhaInicial: string;
  sessao: SessaoAdmin;
}): Promise<ResultadoAprovacao> {
  const { id, cupom, senhaInicial, sessao } = opcoes;

  const pendente = await prisma.influencer.findUnique({ where: { id } });
  if (!pendente || pendente.status !== "PENDING") return { resultado: "ja-decidido" };

  const coupon = demoCouponData(cupom);
  const emUso = await prisma.coupon.findFirst({
    where: { OR: [{ yampiPromoId: coupon.yampiPromoId }, { code: coupon.code }] },
  });
  if (emUso) throw new BusinessRuleError(`cupom ${coupon.code} já mapeado`, "coupon_taken");

  // Escrita aninhada: status + cupom + senha num comando só (atômico).
  await prisma.influencer.update({
    where: { id },
    data: {
      status: "ACTIVE",
      passwordHash: await hashPassword(senhaInicial),
      coupon: { create: coupon },
    },
  });
  await moverCandidatoDaInscricao(id, "CLOSED");
  await registrarAcao(sessao, "influenciador.aprovado", id, `cupom ${coupon.code}`);
  return { resultado: "aprovado", emailFalhou: false };
}

/** Aprovação com a Yampi real: vincula um promocode existente da loja. */
export async function aprovarInfluenciador(opcoes: {
  id: string;
  yampiPromoId: string;
  sessao: SessaoAdmin;
}): Promise<ResultadoAprovacao> {
  const { id, yampiPromoId, sessao } = opcoes;

  const pendente = await prisma.influencer.findUnique({ where: { id } });
  if (!pendente || pendente.status !== "PENDING") return { resultado: "ja-decidido" };

  const emUso = await prisma.coupon.findUnique({ where: { yampiPromoId } });
  if (emUso) throw new BusinessRuleError(`promocode ${yampiPromoId} já mapeado`, "coupon_taken");

  const promocode = await getCheckoutProvider().getCoupon(yampiPromoId);

  await prisma.influencer.update({
    where: { id },
    data: {
      status: "ACTIVE",
      coupon: { create: couponRecord(promocode) },
    },
  });
  await moverCandidatoDaInscricao(id, "CLOSED");

  // Daqui em diante é melhor esforço: a aprovação já está gravada e não
  // pode ser desfeita por falha de e-mail nem de sincronização (o botão
  // "Resincronizar pedidos" recupera o backfill a qualquer momento).
  try {
    await backfillOrders();
  } catch (erro) {
    console.error("Backfill após aprovação falhou (recuperável pelo Resincronizar):", erro);
  }

  let emailFalhou = false;
  try {
    await issueAndSendMagicLink(pendente);
  } catch (erro) {
    emailFalhou = true;
    console.error(`E-mail de boas-vindas para ${pendente.email} falhou:`, erro);
  }

  await registrarAcao(sessao, "influenciador.aprovado", pendente.name, `cupom ${promocode.code}`);
  return { resultado: "aprovado", emailFalhou };
}

/**
 * Aprovação com cupom da Bestfy: o admin digita o código criado na Bestfy (não
 * há lista de cupons dela para escolher). O código não pode repetir o de outro
 * influenciador, nem com outra grafia ("PEDRÃO" = "pedrao"). As vendas da
 * Bestfy que já chegaram com esse código são ligadas ao cupom novo, e o
 * influenciador recebe o e-mail de acesso, como na aprovação pela Yampi.
 */
export async function aprovarInfluenciadorComCupomBestfy(opcoes: {
  id: string;
  cupom: CupomBestfyInput;
  sessao: SessaoAdmin;
}): Promise<ResultadoAprovacao> {
  const { id, cupom, sessao } = opcoes;

  const pendente = await prisma.influencer.findUnique({ where: { id } });
  if (!pendente || pendente.status !== "PENDING") return { resultado: "ja-decidido" };

  const dados = cupomBestfyData(cupom);
  const existentes: { yampiPromoId: string; code: string }[] = await prisma.coupon.findMany({
    select: { yampiPromoId: true, code: true },
  });
  if (
    existentes.some((c) => c.yampiPromoId === dados.yampiPromoId) ||
    encontrarCupomPorCodigo(existentes, dados.code)
  ) {
    throw new BusinessRuleError(`cupom ${dados.code} já mapeado`, "coupon_taken");
  }

  const aprovado = await prisma.influencer.update({
    where: { id },
    data: { status: "ACTIVE", coupon: { create: dados } },
    select: { coupon: { select: { id: true, code: true } } },
  });
  await moverCandidatoDaInscricao(id, "CLOSED");

  // Melhor esforço, como na aprovação pela Yampi: a aprovação já está gravada.
  if (aprovado.coupon) {
    try {
      await religarVendasDaBestfy(aprovado.coupon);
    } catch (erro) {
      console.error("Não foi possível ligar vendas anteriores da Bestfy ao cupom novo:", erro);
    }
  }

  let emailFalhou = false;
  try {
    await issueAndSendMagicLink(pendente);
  } catch (erro) {
    emailFalhou = true;
    console.error(`E-mail de boas-vindas para ${pendente.email} falhou:`, erro);
  }

  await registrarAcao(sessao, "influenciador.aprovado", pendente.name, `cupom ${dados.code} (Bestfy)`);
  return { resultado: "aprovado", emailFalhou };
}

/** Recusa (apaga) uma inscrição pendente; repetir é inofensivo. */
export async function recusarInscricao(opcoes: { id: string; sessao: SessaoAdmin }): Promise<void> {
  const { id, sessao } = opcoes;
  const influencer = await prisma.influencer.findUnique({ where: { id } });
  if (influencer && influencer.status === "PENDING") {
    // O candidato fica na Prospecção como descartado (a ligação vira nula ao apagar).
    await moverCandidatoDaInscricao(id, "DISCARDED");
    await prisma.influencer.delete({ where: { id } });
    await registrarAcao(sessao, "influenciador.recusado", influencer.name, influencer.email);
  }
}

/** Alterna ativo/inativo; devolve o código do aviso para o toast, ou null se o id não existe. */
export async function alternarStatusInfluenciador(opcoes: {
  id: string;
  sessao: SessaoAdmin;
}): Promise<"influenciador-ativado" | "influenciador-desativado" | null> {
  const { id, sessao } = opcoes;
  const influencer = await prisma.influencer.findUnique({ where: { id } });
  if (!influencer) return null;

  const ativar = influencer.status !== "ACTIVE";
  await prisma.influencer.update({
    where: { id },
    data: { status: ativar ? "ACTIVE" : "INACTIVE" },
  });
  await registrarAcao(
    sessao,
    ativar ? "influenciador.ativado" : "influenciador.desativado",
    influencer.name,
    influencer.email,
  );
  return ativar ? "influenciador-ativado" : "influenciador-desativado";
}
