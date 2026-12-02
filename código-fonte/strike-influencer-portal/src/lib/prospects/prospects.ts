import type { ContentNetworkValue } from "@/lib/content/labels";
import { addDays, startOfDayBrazil } from "@/lib/dates/dateRanges";

/**
 * Prospecção de novos influenciadores: regras puras (sem banco), cobertas pelos
 * testes unitários. Os números de cada candidato (seguidores, engajamento) são
 * preenchidos pela equipe a partir do perfil público.
 */

/** Etapas do funil, na ordem; espelham o enum ProspectStage do schema.prisma. */
export const PROSPECT_STAGES = ["IDENTIFIED", "CONTACTED", "NEGOTIATING", "CLOSED", "DISCARDED"] as const;
export type ProspectStageValue = (typeof PROSPECT_STAGES)[number];

/** Etapas em aberto: o candidato ainda pode avançar e tem próximo contato. */
export const OPEN_PROSPECT_STAGES = ["IDENTIFIED", "CONTACTED", "NEGOTIATING"] as const;

export const PROSPECT_STAGE_LABELS: Record<ProspectStageValue, string> = {
  IDENTIFIED: "Identificado",
  CONTACTED: "Em contato",
  NEGOTIATING: "Negociando",
  CLOSED: "Fechado",
  DISCARDED: "Descartado",
};

export function isOpenStage(stage: ProspectStageValue): boolean {
  return (OPEN_PROSPECT_STAGES as readonly string[]).includes(stage);
}

/**
 * Usuário na rede como a equipe colou: "@Fulana", "fulana", ou o link do
 * perfil (instagram.com/fulana, tiktok.com/@fulana). Fica sem "@", sem barra
 * e em minúsculas, para o mesmo perfil não entrar duas vezes.
 */
export function normalizeHandle(valor: string): string {
  let handle = valor.trim();
  const doLink = handle.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:instagram\.com|tiktok\.com)\/@?([^/?#\s]+)/i);
  if (doLink) handle = doLink[1];
  return handle.replace(/^@+/, "").replace(/\/+$/, "").toLowerCase();
}

/** Formato aceito depois de normalizar: letras, números, ponto, sublinhado e hífen. */
export const HANDLE_PATTERN = /^[a-z0-9._-]{1,60}$/;

/**
 * Origem gravada no candidato que chega pela tela pública "Quero ser
 * influenciador" (/inscricao). A Prospecção usa para marcar e listar essas
 * inscrições para a equipe analisar.
 */
export const ORIGEM_INSCRICAO = "Inscrição pelo site";

/** Link do perfil público, quando a rede tem um endereço conhecido. */
export function profileUrl(network: ContentNetworkValue, handle: string): string | null {
  if (network === "INSTAGRAM") return `https://www.instagram.com/${handle}/`;
  if (network === "TIKTOK") return `https://www.tiktok.com/@${handle}`;
  return null;
}

/** Porte do perfil pelo número de seguidores (faixas usuais do mercado de influência). */
export const PROSPECT_TIERS = ["NANO", "MICRO", "MEDIO", "MACRO", "MEGA"] as const;
export type ProspectTier = (typeof PROSPECT_TIERS)[number];

export const PROSPECT_TIER_LABELS: Record<ProspectTier, string> = {
  NANO: "Nano (até 10 mil)",
  MICRO: "Micro (10 mil a 100 mil)",
  MEDIO: "Médio (100 mil a 500 mil)",
  MACRO: "Macro (500 mil a 1 milhão)",
  MEGA: "Mega (1 milhão ou mais)",
};

export const PROSPECT_TIER_SHORT: Record<ProspectTier, string> = {
  NANO: "Nano",
  MICRO: "Micro",
  MEDIO: "Médio",
  MACRO: "Macro",
  MEGA: "Mega",
};

export function tierFor(followers: number | null): ProspectTier | null {
  if (followers === null) return null;
  if (followers < 10_000) return "NANO";
  if (followers < 100_000) return "MICRO";
  if (followers < 500_000) return "MEDIO";
  if (followers < 1_000_000) return "MACRO";
  return "MEGA";
}

/**
 * Interações estimadas por publicação: seguidores × taxa de engajamento.
 * Ex.: 40 mil seguidores com 3,5% → 1.400 curtidas e comentários por post.
 */
export function estimatedInteractions(followers: number | null, engagementRate: number | null): number | null {
  if (followers === null || engagementRate === null) return null;
  return Math.round((followers * engagementRate) / 100);
}

/** Pesos do potencial; somam 1. Ver `withPotential`. */
export const POTENTIAL_WEIGHT_ENGAGEMENT = 0.35;
export const POTENTIAL_WEIGHT_INTERACTIONS = 0.35;
export const POTENTIAL_WEIGHT_FIT = 0.3;

export interface PotentialInput {
  engagementRate: number | null;
  followers: number | null;
  fitScore: number | null;
}

function normalizador(valores: Array<number | null>) {
  const presentes = valores.filter((v): v is number => v !== null);
  if (presentes.length === 0) return () => null;
  const min = Math.min(...presentes);
  const max = Math.max(...presentes);
  return (v: number | null): number | null => {
    if (v === null) return null;
    // Todos iguais: ninguém fica atrás de ninguém (nota cheia se o valor existe).
    if (max === min) return v > 0 ? 1 : 0;
    return (v - min) / (max - min);
  };
}

/**
 * Potencial de 0 a 100 de cada candidato, comparando-o com os demais da lista
 * (como a pontuação das Análises): engajamento 35%, interações estimadas por
 * post 35% e aderência à marca (nota da equipe) 30%. Medida em branco não
 * zera: o peso dela vai para as outras. Sem nenhuma medida, ou com um
 * candidato só, o potencial fica nulo.
 */
export function withPotential<T extends PotentialInput>(linhas: T[]): Array<T & { potential: number | null }> {
  const interacoes = linhas.map((l) => estimatedInteractions(l.followers, l.engagementRate));
  const normEngajamento = normalizador(linhas.map((l) => l.engagementRate));
  const normInteracoes = normalizador(interacoes);
  const normAderencia = normalizador(linhas.map((l) => l.fitScore));

  return linhas.map((linha, i) => {
    if (linhas.length < 2) return { ...linha, potential: null };
    const termos = [
      { peso: POTENTIAL_WEIGHT_ENGAGEMENT, valor: normEngajamento(linha.engagementRate) },
      { peso: POTENTIAL_WEIGHT_INTERACTIONS, valor: normInteracoes(interacoes[i]) },
      { peso: POTENTIAL_WEIGHT_FIT, valor: normAderencia(linha.fitScore) },
    ].filter((t): t is { peso: number; valor: number } => t.valor !== null);
    if (termos.length === 0) return { ...linha, potential: null };
    const pesoTotal = termos.reduce((s, t) => s + t.peso, 0);
    const potencial = (termos.reduce((s, t) => s + t.peso * t.valor, 0) / pesoTotal) * 100;
    return { ...linha, potential: potencial };
  });
}

export interface FunnelSummary {
  porEtapa: Record<ProspectStageValue, number>;
  total: number;
  abertos: number;
  /** Fechados ÷ (fechados + descartados): de quem já teve desfecho, quantos viraram influenciador. */
  taxaDeFechamento: number | null;
}

export function funnelSummary(contagens: Partial<Record<ProspectStageValue, number>>): FunnelSummary {
  const porEtapa = Object.fromEntries(PROSPECT_STAGES.map((s) => [s, contagens[s] ?? 0])) as Record<
    ProspectStageValue,
    number
  >;
  const total = PROSPECT_STAGES.reduce((s, etapa) => s + porEtapa[etapa], 0);
  const abertos = OPEN_PROSPECT_STAGES.reduce((s, etapa) => s + porEtapa[etapa], 0);
  const desfechos = porEtapa.CLOSED + porEtapa.DISCARDED;
  return { porEtapa, total, abertos, taxaDeFechamento: desfechos > 0 ? porEtapa.CLOSED / desfechos : null };
}

/** Fim do dia de hoje no horário de Brasília: o próximo contato "vence" no dia marcado, a qualquer hora. */
export function fimDoDiaBrazil(agora: Date = new Date()): Date {
  return addDays(startOfDayBrazil(agora), 1);
}

/** Candidato em aberto cujo próximo contato é hoje ou já passou (pelo dia, no horário de Brasília). */
export function isFollowUpDue(
  prospect: { stage: ProspectStageValue; nextContactAt: Date | null },
  agora: Date = new Date(),
): boolean {
  return isOpenStage(prospect.stage) && prospect.nextContactAt !== null && prospect.nextContactAt < fimDoDiaBrazil(agora);
}

/** Dias inteiros desde `desde` (0 no mesmo dia). */
export function diasDesde(desde: Date, agora: Date = new Date()): number {
  return Math.max(0, Math.floor((agora.getTime() - desde.getTime()) / (24 * 60 * 60 * 1000)));
}
