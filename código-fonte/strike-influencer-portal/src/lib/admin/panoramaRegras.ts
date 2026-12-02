import type { PontoDeAtencao } from "@/lib/analytics/insights";
import type { GoalProgress, GoalStatus } from "@/lib/goals/goals";

/**
 * Regras puras do Panorama (sem banco), cobertas pelos testes unitários:
 * acumulado do mês dia a dia, saudação, resumo das metas e a lista
 * "Precisa de você".
 */

/** Quantos dias tem o mês "AAAA-MM". */
export function diasNoMes(monthKey: string): number {
  const [ano, mes] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

/**
 * Vendas acumuladas por dia do mês, do dia 1 até `ateDia` (inclusive).
 * `vendas` traz o dia no fuso de Brasília ("AAAA-MM-DD"); o que não é do mês
 * é ignorado.
 */
export function acumuladoPorDia(
  vendas: ReadonlyArray<{ dia: string; valor: number }>,
  monthKey: string,
  ateDia: number,
): number[] {
  const porDia = new Array<number>(Math.max(ateDia, 0)).fill(0);
  for (const venda of vendas) {
    if (!venda.dia.startsWith(`${monthKey}-`)) continue;
    const dia = Number(venda.dia.slice(8, 10));
    if (dia >= 1 && dia <= ateDia) porDia[dia - 1] += venda.valor;
  }
  let soma = 0;
  // Arredonda em centavos a cada passo para a soma não acumular erro de ponto flutuante.
  return porDia.map((valor) => (soma = Math.round((soma + valor) * 100) / 100));
}

/** "Bom dia", "Boa tarde" ou "Boa noite" pela hora de Brasília. */
export function saudacao(agora: Date = new Date()): string {
  const hora = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hourCycle: "h23" }).format(agora),
  );
  // De madrugada ainda é "boa noite" para quem está acordado.
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

export interface ResumoDeMetas {
  batida: number;
  noRitmo: number;
  abaixo: number;
  semMeta: number;
  /** Soma das metas de vendas definidas (padrão ou ajustada). */
  metaSomada: number;
  /** Nomes de quem está abaixo do ritmo, na ordem recebida. */
  nomesAbaixo: string[];
}

const ABAIXO: ReadonlyArray<GoalStatus> = ["ABAIXO_DO_RITMO", "NAO_BATIDA"];

/** Situação da meta de VENDAS de cada influenciador ativo no mês. */
export function resumirMetas(linhas: ReadonlyArray<{ name: string; revenue: GoalProgress }>): ResumoDeMetas {
  const resumo: ResumoDeMetas = { batida: 0, noRitmo: 0, abaixo: 0, semMeta: 0, metaSomada: 0, nomesAbaixo: [] };
  for (const linha of linhas) {
    const { status, target } = linha.revenue;
    if (target !== null) resumo.metaSomada += target;
    if (status === "BATIDA") resumo.batida += 1;
    else if (status === "NO_RITMO") resumo.noRitmo += 1;
    else if (ABAIXO.includes(status)) {
      resumo.abaixo += 1;
      resumo.nomesAbaixo.push(linha.name);
    } else resumo.semMeta += 1;
  }
  return resumo;
}

export interface ItemDeAcao {
  id: string;
  /** "alerta": dinheiro ou resultado em risco; "rotina": fila do dia a dia. */
  tom: "alerta" | "rotina";
  titulo: string;
  detalhe: string;
  href?: string;
  nomes?: string[];
}

const MAX_NOMES = 4;
const nomesCurtos = (nomes: string[]) =>
  nomes.length > MAX_NOMES ? [...nomes.slice(0, MAX_NOMES), `e mais ${nomes.length - MAX_NOMES}`] : nomes;
const plural = (n: number, singular: string, pluralForma: string) => (n === 1 ? singular : pluralForma);

/** Pontos de atenção das Análises que também entram no Panorama (os demais viram itens próprios ou não cabem aqui). */
const PONTOS_DO_PANORAMA = ["estornos", "envio-sem-retorno", "queda", "sem-venda"] as const;

/**
 * "Precisa de você": o que a equipe tem para resolver agora, do que pesa no
 * dinheiro ao que é rotina. Só entra o que existe; lista vazia = tudo em dia.
 */
export function montarAcoes(entrada: {
  inscricoesPendentes: number;
  conteudosPendentes: number;
  contatosVencidos: number;
  comissoesSemPagamento: { quantidade: number; mesRotulo: string; mesKey: string };
  resumoDeMetas: Pick<ResumoDeMetas, "abaixo" | "nomesAbaixo">;
  pontos: ReadonlyArray<PontoDeAtencao>;
  /** Ativos sem conteúdo conferido há `dias` ou mais (merito/regras.ts, quemEstaParado). */
  semConteudo?: { nomes: string[]; dias: number };
}): ItemDeAcao[] {
  const acoes: ItemDeAcao[] = [];
  const { comissoesSemPagamento: comissoes } = entrada;

  if (comissoes.quantidade > 0) {
    acoes.push({
      id: "comissoes",
      tom: "alerta",
      titulo: `${comissoes.quantidade} ${plural(comissoes.quantidade, "comissão", "comissões")} de ${comissoes.mesRotulo} sem pagamento`,
      detalhe: "Marque como pago depois de transferir.",
      href: `/admin?month=${comissoes.mesKey}`,
    });
  }

  for (const id of PONTOS_DO_PANORAMA) {
    const ponto = entrada.pontos.find((p) => p.id === id);
    if (!ponto) continue;
    acoes.push({
      id: ponto.id,
      tom: "alerta",
      titulo: ponto.titulo,
      detalhe: ponto.detalhe,
      href: ponto.href,
      // pontosDeAtencao já limita os nomes e acrescenta "e mais N".
      nomes: ponto.nomes,
    });
  }

  if (entrada.resumoDeMetas.abaixo > 0) {
    const n = entrada.resumoDeMetas.abaixo;
    acoes.push({
      id: "metas",
      tom: "alerta",
      titulo: `${n} ${plural(n, "influenciador abaixo", "influenciadores abaixo")} do ritmo da meta`,
      detalhe: "No ritmo atual, não chegam à meta de vendas do mês.",
      href: "/admin/goals",
      nomes: nomesCurtos(entrada.resumoDeMetas.nomesAbaixo),
    });
  }

  if (entrada.inscricoesPendentes > 0) {
    const n = entrada.inscricoesPendentes;
    acoes.push({
      id: "inscricoes",
      tom: "rotina",
      titulo: `${n} ${plural(n, "inscrição", "inscrições")} para aprovar`,
      detalhe: "Aprovar cria o cupom e libera o acesso ao painel.",
      href: "/admin/influencers/pending",
    });
  }

  if (entrada.conteudosPendentes > 0) {
    const n = entrada.conteudosPendentes;
    acoes.push({
      id: "conteudos",
      tom: "rotina",
      titulo: `${n} ${plural(n, "conteúdo", "conteúdos")} para conferir`,
      detalhe: "Só conteúdo conferido conta na pontuação e nas metas.",
      href: "/admin/content",
    });
  }

  if (entrada.semConteudo && entrada.semConteudo.nomes.length > 0) {
    const { nomes, dias } = entrada.semConteudo;
    const n = nomes.length;
    acoes.push({
      id: "sem-conteudo",
      tom: "rotina",
      titulo: `${n} ${plural(n, "influenciador", "influenciadores")} sem conteúdo há ${dias} dias ou mais`,
      detalhe: "Chame pelo WhatsApp ou registre o que já postaram, para a carga deles subir.",
      href: "/admin/content/new",
      nomes: nomesCurtos(nomes),
    });
  }

  if (entrada.contatosVencidos > 0) {
    const n = entrada.contatosVencidos;
    acoes.push({
      id: "contatos",
      tom: "rotina",
      titulo: `${n} ${plural(n, "contato", "contatos")} de prospecção para hoje`,
      detalhe: "Candidatos com o próximo contato marcado para hoje ou antes.",
      href: "/admin/prospects?followUp=1",
    });
  }

  return acoes;
}
