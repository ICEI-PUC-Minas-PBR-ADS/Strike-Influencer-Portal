import type { ContentTypeValue } from "@/lib/content/labels";
import type { Anilha } from "@/lib/merito/regras";

/**
 * Geometria da barra de carga (components/merito/BarraDeCarga.tsx): função
 * pura, para o desenho ser testável e igual no servidor e no navegador.
 *
 * A barra é simétrica, como na academia: as anilhas entram pelo colar e vão
 * para a ponta. Aqui se calcula só o lado direito; o esquerdo é o espelho.
 * O que não cabe na manga vira um "+N" na ponta.
 */

export const LARGURA = 640;
export const ALTURA = 200;
export const CENTRO_Y = ALTURA / 2;

/** Onde a manga começa (colar) e termina (ponta), no lado direito. */
export const COLAR_X = 436;
export const PONTA_X = 624;
const FOLGA_NA_PONTA = 10;
const ESPACO = 3;

export const TAMANHO_DA_ANILHA: Record<ContentTypeValue, { largura: number; altura: number }> = {
  REEL: { largura: 18, altura: 172 },
  POST: { largura: 14, altura: 128 },
  STORY: { largura: 10, altura: 88 },
};

export interface AnilhaPosicionada {
  anilha: Anilha;
  /** Ordem de entrada na barra (para escalonar a animação). */
  indice: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
}

export interface DesenhoDaBarra {
  direita: AnilhaPosicionada[];
  /** Anilhas que não couberam na manga. */
  sobrando: number;
  /** Onde a última anilha terminou (para posicionar o "+N"). */
  fimX: number;
}

/** Posições das anilhas no lado direito; o lado esquerdo é `LARGURA - x - largura`. */
export function desenharBarra(anilhas: readonly Anilha[]): DesenhoDaBarra {
  const limite = PONTA_X - FOLGA_NA_PONTA;
  const direita: AnilhaPosicionada[] = [];
  let x = COLAR_X + ESPACO;
  for (const anilha of anilhas) {
    const tamanho = TAMANHO_DA_ANILHA[anilha.type];
    if (x + tamanho.largura > limite) break;
    direita.push({
      anilha,
      indice: direita.length,
      x,
      y: CENTRO_Y - tamanho.altura / 2,
      largura: tamanho.largura,
      altura: tamanho.altura,
    });
    x += tamanho.largura + ESPACO;
  }
  return { direita, sobrando: anilhas.length - direita.length, fimX: x };
}

/** x do espelho no lado esquerdo. */
export const espelhoX = (posicao: Pick<AnilhaPosicionada, "x" | "largura">) => LARGURA - posicao.x - posicao.largura;
