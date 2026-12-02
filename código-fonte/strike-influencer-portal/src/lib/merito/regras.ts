import { CONTENT_TYPE_POINTS } from "@/lib/analytics/contentPoints";
import { mesDe } from "@/lib/influencers/commission";
import {
  CONTENT_TYPE_LABELS,
  CONTENT_TYPE_LABELS_PLURAL,
  type ContentNetworkValue,
  type ContentStatusValue,
  type ContentTypeValue,
} from "@/lib/content/labels";

/**
 * Mérito do influenciador ("Conquistas"): regras puras, sem banco, cobertas
 * pelos testes unitários (tests/unit/merito.test.ts).
 *
 * A ideia é a de uma barra de academia: cada conteúdo CONFERIDO pela equipe
 * vira uma anilha na barra do mês. Reel é a anilha grande (3 pts), post a
 * média (2 pts) e story a pequena (1 pt) — a mesma régua da pontuação das
 * Análises (analytics/contentPoints.ts). A carga zera no dia 1 de cada mês.
 *
 * Para mudar nomes ou faixas dos níveis, editar NIVEIS abaixo. O campo
 * `beneficio` é opcional: preenchido, aparece para o influenciador como o que
 * aquele nível dá. Só preencher com o que a Strike de fato vai cumprir.
 */

export interface Nivel {
  id: string;
  nome: string;
  /** Pontos no mês a partir dos quais o nível vale. */
  minimo: number;
  /** Uma frase para o influenciador, no tom da marca. */
  frase: string;
  /** O que o nível dá, se a Strike decidir oferecer algo. Vazio = só reconhecimento. */
  beneficio?: string;
}

export const NIVEIS: readonly Nivel[] = [
  {
    id: "aquecimento",
    nome: "Aquecimento",
    minimo: 0,
    frase: "Cada conteúdo conferido vira uma anilha na sua barra.",
  },
  {
    id: "em-serie",
    nome: "Em série",
    minimo: 6,
    frase: "Você pegou o ritmo. Frequência é o que faz a marca lembrar de você.",
  },
  {
    id: "carga-alta",
    nome: "Carga alta",
    minimo: 12,
    frase: "Barra pesada. Seu conteúdo está trabalhando pela Strike o mês todo.",
  },
  {
    id: "carga-maxima",
    nome: "Carga máxima",
    minimo: 20,
    frase: "Topo da escada do mês. Agora o desafio é o seu próprio recorde.",
  },
];

export function pontosDoTipo(type: ContentTypeValue): number {
  return CONTENT_TYPE_POINTS[type] ?? 0;
}

export interface SituacaoDoNivel {
  atual: Nivel;
  indice: number;
  proximo: Nivel | null;
  /** Pontos que faltam para o próximo nível (0 no último). */
  faltam: number;
  /** Quanto do caminho entre o nível atual e o próximo já foi feito, de 0 a 1 (1 no último). */
  progresso: number;
}

/** Em que nível uma carga de `pontos` está, e quanto falta para o próximo. */
export function nivelDaCarga(pontos: number, niveis: readonly Nivel[] = NIVEIS): SituacaoDoNivel {
  const total = Math.max(0, Math.floor(pontos));
  let indice = 0;
  for (let i = 0; i < niveis.length; i++) {
    if (total >= niveis[i].minimo) indice = i;
  }
  const atual = niveis[indice];
  const proximo = niveis[indice + 1] ?? null;
  if (!proximo) return { atual, indice, proximo: null, faltam: 0, progresso: 1 };
  const faixa = proximo.minimo - atual.minimo;
  return {
    atual,
    indice,
    proximo,
    faltam: proximo.minimo - total,
    progresso: faixa > 0 ? (total - atual.minimo) / faixa : 1,
  };
}

/** "a", "a e b", "a, b e c". */
export function listaEmPortugues(itens: readonly string[]): string {
  if (itens.length <= 1) return itens[0] ?? "";
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

/** "1 reel", "3 stories": quantidade com o tipo em minúsculas, no singular ou plural. */
export function quantidadeDoTipo(type: ContentTypeValue, quantidade: number): string {
  const rotulo = quantidade === 1 ? CONTENT_TYPE_LABELS[type].toLowerCase() : CONTENT_TYPE_LABELS_PLURAL[type];
  return `${quantidade} ${rotulo}`;
}

/** Ordem dos tipos do mais pesado ao mais leve (como se carrega uma barra). */
export const TIPOS_DO_MAIS_PESADO: readonly ContentTypeValue[] = ["REEL", "POST", "STORY"];

/** "2 reels, 1 post e 3 stories". Vazio quando não há nada. */
export function resumoPorTipo(contagem: Partial<Record<ContentTypeValue, number>>): string {
  return listaEmPortugues(
    TIPOS_DO_MAIS_PESADO.filter((type) => (contagem[type] ?? 0) > 0).map((type) =>
      quantidadeDoTipo(type, contagem[type] ?? 0),
    ),
  );
}

/**
 * O jeito mais curto de completar `faltam` pontos: reels primeiro e o resto
 * com um post (2) ou um story (1). Ex.: 4 → "1 reel e 1 story". Vazio para 0.
 */
export function sugestaoParaFaltam(faltam: number): string {
  if (faltam <= 0) return "";
  const contagem: Partial<Record<ContentTypeValue, number>> = {};
  const reels = Math.floor(faltam / pontosDoTipo("REEL"));
  if (reels > 0) contagem.REEL = reels;
  const resto = faltam - reels * pontosDoTipo("REEL");
  if (resto === pontosDoTipo("POST")) contagem.POST = 1;
  else if (resto > 0) contagem.STORY = resto;
  return resumoPorTipo(contagem);
}

// ---------------------------------------------------------------------------
// Anilhas da barra
// ---------------------------------------------------------------------------

/** O que a carga precisa saber de cada conteúdo. */
export interface ConteudoParaCarga {
  id: string;
  type: ContentTypeValue;
  network: ContentNetworkValue;
  status: ContentStatusValue;
  publishedAt: Date;
  url: string | null;
  /** Modelo (produto) mostrado, se informado. */
  produto: string | null;
}

export interface Anilha {
  id: string;
  type: ContentTypeValue;
  pontos: number;
  /** Aguardando conferência: aparece vazada e ainda não soma. */
  pendente: boolean;
  url: string | null;
  /** Texto curto para o leitor de tela e a dica ao passar o mouse. */
  descricao: string;
}

const formatarDiaCurto = (data: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(data);

function descreverAnilha(conteudo: ConteudoParaCarga): string {
  const partes = [`${CONTENT_TYPE_LABELS[conteudo.type]} de ${formatarDiaCurto(conteudo.publishedAt)}`];
  if (conteudo.produto) partes.push(conteudo.produto);
  partes.push(
    conteudo.status === "REVIEWED"
      ? `+${pontosDoTipo(conteudo.type)} ${pontosDoTipo(conteudo.type) === 1 ? "ponto" : "pontos"}`
      : "aguardando conferência",
  );
  return partes.join(", ");
}

/**
 * Anilhas na ordem em que entram na barra: as conferidas da mais pesada para a
 * mais leve (a mais pesada fica junto do colar, como na academia) e, dentro do
 * mesmo peso, pela data; as pendentes por último, na ponta.
 */
export function montarAnilhas(conteudos: readonly ConteudoParaCarga[]): Anilha[] {
  const peso = (c: ConteudoParaCarga) => (c.status === "REVIEWED" ? pontosDoTipo(c.type) : -1);
  return [...conteudos]
    .sort((a, b) => peso(b) - peso(a) || a.publishedAt.getTime() - b.publishedAt.getTime() || a.id.localeCompare(b.id))
    .map((conteudo) => ({
      id: conteudo.id,
      type: conteudo.type,
      pontos: pontosDoTipo(conteudo.type),
      pendente: conteudo.status !== "REVIEWED",
      url: conteudo.url,
      descricao: descreverAnilha(conteudo),
    }));
}

// ---------------------------------------------------------------------------
// Frequência e recorde
// ---------------------------------------------------------------------------

const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Número da semana (começando na segunda-feira) em que `data` cai no fuso de
 * Brasília. Só serve para comparar semanas entre si.
 */
export function semanaDe(data: Date): number {
  const diaLocal = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
  const dias = Math.round(Date.parse(`${diaLocal}T00:00:00Z`) / DIA_MS);
  // 01/01/1970 foi uma quinta: somar 3 faz a semana virar na segunda.
  return Math.floor((dias + 3) / 7);
}

/**
 * Semanas seguidas com pelo menos um conteúdo conferido. A sequência termina
 * na semana atual se ela já tem conteúdo, ou na anterior (a semana corrente
 * ainda pode receber o post, então não quebra a sequência antes da hora).
 */
export function frequenciaEmSemanas(datas: readonly Date[], agora: Date = new Date()): number {
  const semanas = new Set(datas.map(semanaDe));
  const atual = semanaDe(agora);
  let semana = semanas.has(atual) ? atual : atual - 1;
  let seguidas = 0;
  while (semanas.has(semana)) {
    seguidas += 1;
    semana -= 1;
  }
  return seguidas;
}

export interface Recorde {
  mes: string;
  pontos: number;
}

/** Melhor mês ANTERIOR ao atual (maior carga; no empate, o mais recente). Nulo se nenhum teve pontos. */
export function recordeAnterior(pontosPorMes: ReadonlyMap<string, number>, mesAtual: string): Recorde | null {
  let melhor: Recorde | null = null;
  for (const [mes, pontos] of pontosPorMes) {
    if (mes >= mesAtual || pontos <= 0) continue;
    if (!melhor || pontos > melhor.pontos || (pontos === melhor.pontos && mes > melhor.mes)) melhor = { mes, pontos };
  }
  return melhor;
}

/** A partir de quantos dias sem conteúdo conferido o Panorama avisa a equipe. */
export const DIAS_SEM_CONTEUDO = 14;

/**
 * Nomes de quem está há `dias` ou mais sem conteúdo conferido. Quem nunca
 * teve conteúdo conta a partir da entrada no programa, para um cadastro novo
 * não aparecer como parado no primeiro dia.
 */
export function quemEstaParado(
  linhas: ReadonlyArray<{ name: string; desde: Date; ultimoConteudo: Date | null }>,
  agora: Date = new Date(),
  dias: number = DIAS_SEM_CONTEUDO,
): string[] {
  const limite = agora.getTime() - dias * DIA_MS;
  return linhas.filter((linha) => (linha.ultimoConteudo ?? linha.desde).getTime() <= limite).map((linha) => linha.name);
}

// ---------------------------------------------------------------------------
// Carga do mês (o que o Painel e a página Conquistas mostram no topo)
// ---------------------------------------------------------------------------

export interface CargaDoMes {
  mes: string;
  pontos: number;
  /** Conteúdos conferidos no mês, por tipo. */
  contagem: Partial<Record<ContentTypeValue, number>>;
  conferidos: number;
  pendentes: number;
  anilhas: Anilha[];
  nivel: SituacaoDoNivel;
  /** "1 reel e 1 story": o caminho mais curto até o próximo nível. */
  sugestao: string;
  recorde: Recorde | null;
  /** Semanas seguidas com conteúdo conferido. */
  frequencia: number;
  /** Pontos de cada mês com conteúdo conferido (inclui o atual). */
  pontosPorMes: Map<string, number>;
}

/**
 * Monta a carga do mês de `agora` a partir dos conteúdos do influenciador
 * (os conferidos de meses anteriores entram no recorde e na frequência).
 */
export function calcularCarga(conteudos: readonly ConteudoParaCarga[], agora: Date = new Date()): CargaDoMes {
  const mes = mesDe(agora);
  const doMes = conteudos.filter((c) => mesDe(c.publishedAt) === mes);
  const conferidos = conteudos.filter((c) => c.status === "REVIEWED");

  const pontosPorMes = new Map<string, number>();
  for (const c of conferidos) {
    const chave = mesDe(c.publishedAt);
    pontosPorMes.set(chave, (pontosPorMes.get(chave) ?? 0) + pontosDoTipo(c.type));
  }

  const contagem: Partial<Record<ContentTypeValue, number>> = {};
  let conferidosNoMes = 0;
  for (const c of doMes) {
    if (c.status !== "REVIEWED") continue;
    conferidosNoMes += 1;
    contagem[c.type] = (contagem[c.type] ?? 0) + 1;
  }

  const pontos = pontosPorMes.get(mes) ?? 0;
  const nivel = nivelDaCarga(pontos);
  return {
    mes,
    pontos,
    contagem,
    conferidos: conferidosNoMes,
    pendentes: doMes.length - conferidosNoMes,
    anilhas: montarAnilhas(doMes),
    nivel,
    sugestao: sugestaoParaFaltam(nivel.faltam),
    recorde: recordeAnterior(pontosPorMes, mes),
    frequencia: frequenciaEmSemanas(
      conferidos.map((c) => c.publishedAt),
      agora,
    ),
    pontosPorMes,
  };
}

/** "1 pt", "6 pts". */
export const formatarPontos = (pontos: number) => `${pontos} ${pontos === 1 ? "pt" : "pts"}`;

/**
 * A frase que diz ao influenciador o que fazer agora, a partir da carga do
 * mês: o que falta para o próximo nível e o caminho mais curto até lá; no
 * topo, o recorde a bater. Conteúdo aguardando conferência é lembrado no fim.
 */
export function proximoPasso(
  carga: Pick<CargaDoMes, "mes" | "pontos" | "pendentes" | "nivel" | "sugestao" | "recorde">,
): string {
  const { nivel, pontos, recorde, pendentes } = carga;
  let frase: string;
  if (pontos === 0 && pendentes === 0) {
    frase = `Sua barra está vazia em ${nomeDoMes(carga.mes, false)}. Um reel já coloca ${formatarPontos(pontosDoTipo("REEL"))} nela.`;
  } else if (nivel.proximo) {
    const falta = nivel.faltam === 1 ? "Falta 1 pt" : `Faltam ${nivel.faltam} pts`;
    frase = `${falta} para ${nivel.proximo.nome}. Com ${carga.sugestao} você chega lá.`;
  } else if (recorde && recorde.pontos >= pontos) {
    const diferenca = recorde.pontos - pontos + 1;
    frase = `Você chegou ao topo da escada. Seu recorde é ${formatarPontos(recorde.pontos)}, em ${nomeDoMes(recorde.mes, false)}: mais ${formatarPontos(diferenca)} e você passa dele.`;
  } else {
    frase = "Você chegou ao topo da escada e este já é o seu melhor mês.";
  }
  if (pendentes > 0) {
    frase += ` ${pendentes} ${pendentes === 1 ? "conteúdo está" : "conteúdos estão"} aguardando conferência.`;
  }
  return frase;
}

// ---------------------------------------------------------------------------
// Linha do tempo: conteúdo, envio de produtos e pagamento lado a lado
// ---------------------------------------------------------------------------

export interface EnvioParaLinhaDoTempo {
  id: string;
  shippedAt: Date;
  colecao: string | null;
  itens: ReadonlyArray<{ quantidade: number; produto: string }>;
}

export interface PagamentoParaLinhaDoTempo {
  mes: string;
  pagoEm: Date;
  valor: number;
}

export type EventoDaLinhaDoTempo =
  | { tipo: "conteudo"; id: string; data: Date; conteudo: ConteudoParaCarga; pontos: number }
  | {
      tipo: "envio";
      id: string;
      data: Date;
      envio: EnvioParaLinhaDoTempo;
      pecas: number;
      /** Conteúdos ligados a este envio pela equipe (ou pelo influenciador). */
      conteudosLigados: number;
    }
  | { tipo: "pagamento"; id: string; data: Date; pagamento: PagamentoParaLinhaDoTempo };

export interface MesDaLinhaDoTempo {
  mes: string;
  eventos: EventoDaLinhaDoTempo[];
}

export const pecasDoEnvio = (envio: EnvioParaLinhaDoTempo) =>
  envio.itens.reduce((soma, item) => soma + item.quantidade, 0);

/**
 * Junta conteúdos, envios e pagamentos de comissão numa linha do tempo só,
 * agrupada por mês (do mais recente ao mais antigo), para o influenciador ver
 * o que postou ao lado do que recebeu. Pagamento de valor zero não entra.
 */
export function montarLinhaDoTempo(entrada: {
  conteudos: readonly ConteudoParaCarga[];
  envios: readonly EnvioParaLinhaDoTempo[];
  pagamentos: readonly PagamentoParaLinhaDoTempo[];
  conteudosPorEnvio?: ReadonlyMap<string, number>;
}): MesDaLinhaDoTempo[] {
  const eventos: EventoDaLinhaDoTempo[] = [
    ...entrada.conteudos.map(
      (conteudo): EventoDaLinhaDoTempo => ({
        tipo: "conteudo",
        id: `conteudo-${conteudo.id}`,
        data: conteudo.publishedAt,
        conteudo,
        pontos: conteudo.status === "REVIEWED" ? pontosDoTipo(conteudo.type) : 0,
      }),
    ),
    ...entrada.envios.map(
      (envio): EventoDaLinhaDoTempo => ({
        tipo: "envio",
        id: `envio-${envio.id}`,
        data: envio.shippedAt,
        envio,
        pecas: pecasDoEnvio(envio),
        conteudosLigados: entrada.conteudosPorEnvio?.get(envio.id) ?? 0,
      }),
    ),
    ...entrada.pagamentos
      .filter((pagamento) => pagamento.valor > 0)
      .map(
        (pagamento): EventoDaLinhaDoTempo => ({
          tipo: "pagamento",
          id: `pagamento-${pagamento.mes}`,
          data: pagamento.pagoEm,
          pagamento,
        }),
      ),
  ].sort((a, b) => b.data.getTime() - a.data.getTime() || a.id.localeCompare(b.id));

  const meses: MesDaLinhaDoTempo[] = [];
  for (const evento of eventos) {
    const mes = mesDe(evento.data);
    const ultimo = meses[meses.length - 1];
    if (ultimo && ultimo.mes === mes) ultimo.eventos.push(evento);
    else meses.push({ mes, eventos: [evento] });
  }
  return meses;
}

/** "dezembro de 2026" para "2026-12". */
export function nomeDoMes(mes: string, comAno = true): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    month: "long",
    ...(comAno ? { year: "numeric" as const } : {}),
  }).format(new Date(`${mes}-15T12:00:00-03:00`));
}

/** "hoje", "ontem", "há 12 dias", pelo calendário de Brasília. */
export function haQuantoTempo(data: Date, agora: Date = new Date()): string {
  const dias = Math.round(
    (Date.parse(`${diaEmBrasilia(agora)}T00:00:00Z`) - Date.parse(`${diaEmBrasilia(data)}T00:00:00Z`)) / DIA_MS,
  );
  if (dias <= 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}

function diaEmBrasilia(data: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}
