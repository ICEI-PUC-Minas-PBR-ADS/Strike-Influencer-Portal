import { getPeriodRangeBrazil, type Period } from "@/lib/dates/dateRanges";
import { formatBRL } from "@/lib/shared/format";

/**
 * Regras puras da tela de Análises (sem banco), cobertas pelos testes
 * unitários: comparação justa com o período anterior, variação, rótulos de
 * período e os "pontos de atenção".
 */

const DIA_MS = 24 * 60 * 60 * 1000;
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

/**
 * Intervalo do período anterior que dá para comparar com o atual. Com o
 * período em andamento (hoje dentro dele), corta o anterior no mesmo ponto:
 * dia 9 de outubro compara com 1 a 9 de setembro, não com setembro inteiro,
 * senão todo começo de mês pareceria uma queda.
 */
export function comparableRange(
  atual: { start: Date; end: Date },
  anterior: { start: Date; end: Date },
  agora: Date = new Date(),
): { start: Date; end: Date; parcial: boolean } {
  if (agora.getTime() >= atual.end.getTime() || agora.getTime() <= atual.start.getTime()) {
    return { ...anterior, parcial: false };
  }
  const decorrido = agora.getTime() - atual.start.getTime();
  const fim = Math.min(anterior.start.getTime() + decorrido, anterior.end.getTime());
  return { start: anterior.start, end: new Date(fim), parcial: true };
}

export interface Variacao {
  /** Variação em %, ou nulo quando o anterior é zero (não há base para comparar). */
  pct: number | null;
  direcao: "alta" | "queda" | "estavel";
}

export function variacao(atual: number, anterior: number): Variacao {
  if (anterior === 0) return { pct: null, direcao: atual > 0 ? "alta" : "estavel" };
  const pct = ((atual - anterior) / Math.abs(anterior)) * 100;
  if (Math.abs(pct) < 0.5) return { pct: 0, direcao: "estavel" };
  return { pct, direcao: pct > 0 ? "alta" : "queda" };
}

/** Rótulo por extenso de um período: "outubro de 2026", "3º trimestre de 2026", "semana de 05/10 a 11/10". */
export function periodKeyLabelPt(period: Period, key: string): string {
  switch (period) {
    case "month": {
      const [ano, mes] = key.split("-").map(Number);
      const nome = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(
        new Date(Date.UTC(ano, mes - 1, 15)),
      );
      return `${nome} de ${ano}`;
    }
    case "quarter": {
      const [ano, q] = key.split("-Q");
      return `${q}º trimestre de ${ano}`;
    }
    case "semiannual": {
      const [ano, h] = key.split("-H");
      return `${h}º semestre de ${ano}`;
    }
    case "year":
      return key;
    case "week": {
      const { start, end } = getPeriodRangeBrazil(period, key);
      const curto = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
      return `semana de ${curto.format(start)} a ${curto.format(new Date(end.getTime() - DIA_MS))}`;
    }
  }
}

/** Rótulo curto para o eixo do gráfico: "out/26", "S41", "T3/26", "1ºS/26", "2026". */
export function shortPeriodTick(period: Period, key: string): string {
  switch (period) {
    case "month": {
      const [ano, mes] = key.split("-");
      return `${MESES_CURTOS.at(Number(mes) - 1)}/${ano.slice(2)}`;
    }
    case "week":
      return `S${Number(key.split("-W")[1])}`;
    case "quarter": {
      const [ano, q] = key.split("-Q");
      return `T${q}/${ano.slice(2)}`;
    }
    case "semiannual": {
      const [ano, h] = key.split("-H");
      return `${h}ºS/${ano.slice(2)}`;
    }
    case "year":
      return key;
  }
}

/** O que os pontos de atenção precisam de cada influenciador no período. */
export interface LinhaParaAtencao {
  influencerId: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
  couponCode: string | null;
  revenue: number;
  orderCount: number;
  investment: number;
}

export interface PontoDeAtencao {
  id: string;
  /** "alerta" pede ação; "info" é contexto. */
  tom: "alerta" | "info";
  titulo: string;
  detalhe: string;
  nomes?: string[];
  href?: string;
}

/** Queda que vira alerta: vendas abaixo da metade do período anterior comparável. */
export const LIMITE_DE_QUEDA = 0.5;
/** Vendas mínimas no período anterior para uma queda ser levada a sério (evita alarme com R$ 30 → R$ 10). */
export const BASE_MINIMA_DE_QUEDA = 100;
const MAX_NOMES = 5;

const lista = (nomes: string[]) =>
  nomes.length > MAX_NOMES ? [...nomes.slice(0, MAX_NOMES), `e mais ${nomes.length - MAX_NOMES}`] : nomes;

/**
 * Pontos de atenção do período, do mais urgente ao contexto. Só entram os que
 * existem: período sem problema não mostra alerta vazio.
 */
export function pontosDeAtencao(
  linhas: LinhaParaAtencao[],
  anteriores: Map<string, { revenue: number }>,
  extras: {
    conteudosAguardando: number;
    contatosVencidos: number;
    estornos: { quantidade: number; valor: number };
    periodoEncerrado: boolean;
  },
): PontoDeAtencao[] {
  const pontos: PontoDeAtencao[] = [];
  const ativosComCupom = linhas.filter((l) => l.status === "ACTIVE" && l.couponCode);

  const semVenda = ativosComCupom.filter((l) => l.orderCount === 0);
  if (semVenda.length > 0) {
    pontos.push({
      id: "sem-venda",
      tom: "alerta",
      titulo: `${semVenda.length} influenciador${semVenda.length === 1 ? "" : "es"} ativo${semVenda.length === 1 ? "" : "s"} sem venda`,
      detalhe: extras.periodoEncerrado ? "Nenhum pedido com o cupom no período." : "Nenhum pedido com o cupom até agora.",
      nomes: lista(semVenda.map((l) => l.name)),
    });
  }

  const semRetorno = linhas.filter((l) => l.investment > 0 && l.revenue === 0);
  if (semRetorno.length > 0) {
    const total = semRetorno.reduce((s, l) => s + l.investment, 0);
    pontos.push({
      id: "envio-sem-retorno",
      tom: "alerta",
      titulo: `${formatBRL(total)} em envios sem venda`,
      detalhe: "Receberam produtos no período e ainda não venderam com o cupom.",
      nomes: lista(semRetorno.map((l) => l.name)),
      href: "/admin/shipments",
    });
  }

  const emQueda = linhas.filter((l) => {
    const antes = anteriores.get(l.influencerId)?.revenue ?? 0;
    return antes >= BASE_MINIMA_DE_QUEDA && l.revenue < antes * LIMITE_DE_QUEDA;
  });
  if (emQueda.length > 0) {
    pontos.push({
      id: "queda",
      tom: "alerta",
      titulo: `${emQueda.length} com vendas abaixo da metade do período anterior`,
      detalhe: "Comparado com o mesmo ponto do período anterior.",
      nomes: lista(emQueda.map((l) => l.name)),
    });
  }

  if (extras.estornos.quantidade > 0) {
    pontos.push({
      id: "estornos",
      tom: "alerta",
      titulo: `${extras.estornos.quantidade} pedido${extras.estornos.quantidade === 1 ? "" : "s"} estornado${extras.estornos.quantidade === 1 ? "" : "s"} no período`,
      detalhe: `${formatBRL(extras.estornos.valor)} que deixaram de contar como venda. Confira as comissões já pagas.`,
      href: "/admin",
    });
  }

  if (extras.conteudosAguardando > 0) {
    pontos.push({
      id: "conteudos",
      tom: "info",
      titulo: `${extras.conteudosAguardando} conteúdo${extras.conteudosAguardando === 1 ? "" : "s"} aguardando conferência`,
      detalhe: "Só conteúdo conferido conta na pontuação e nas metas.",
      href: "/admin/content",
    });
  }

  if (extras.contatosVencidos > 0) {
    pontos.push({
      id: "prospeccao",
      tom: "info",
      titulo: `${extras.contatosVencidos} contato${extras.contatosVencidos === 1 ? "" : "s"} de prospecção para hoje ou atrasado${extras.contatosVencidos === 1 ? "" : "s"}`,
      detalhe: "Candidatos em aberto com o próximo contato vencido.",
      href: "/admin/prospects?followUp=1",
    });
  }

  const totalVendas = linhas.reduce((s, l) => s + l.revenue, 0);
  const comVenda = [...linhas].filter((l) => l.revenue > 0).sort((a, b) => b.revenue - a.revenue);
  if (comVenda.length >= 4 && totalVendas > 0) {
    const top3 = comVenda.slice(0, 3);
    const share = top3.reduce((s, l) => s + l.revenue, 0) / totalVendas;
    pontos.push({
      id: "concentracao",
      tom: "info",
      titulo: `Os 3 maiores fazem ${Math.round(share * 100)}% das vendas`,
      detalhe:
        share >= 0.7
          ? "Vendas concentradas: perder um deles pesa no resultado do programa."
          : "Vendas bem distribuídas entre os influenciadores.",
      nomes: top3.map((l) => l.name),
    });
  }

  return pontos;
}

/** Valor para CSV no formato do Excel em português: vírgula decimal, sem separador de milhar. */
export function numeroCsv(valor: number | null, casas = 2): string {
  if (valor === null || !Number.isFinite(valor)) return "";
  return valor.toFixed(casas).replace(".", ",");
}

/** Escapa um campo de texto para CSV separado por ponto e vírgula. */
export function textoCsv(valor: string | null): string {
  if (valor === null) return "";
  // Fórmula no Excel começa com = + - @: prefixa com apóstrofo para não executar (injeção de CSV).
  const seguro = /^[=+\-@]/.test(valor) ? `'${valor}` : valor;
  return /[;"\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}
