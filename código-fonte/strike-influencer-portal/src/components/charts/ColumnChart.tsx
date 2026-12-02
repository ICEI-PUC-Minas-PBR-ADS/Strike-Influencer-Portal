"use client";

import { useState } from "react";
import { type Formato, formatar, formatarCompacto, tetoRedondo } from "./formatos";
import { useLargura } from "./useLargura";

export interface PontoDeColuna {
  key: string;
  /** Rótulo curto do eixo: "ago", "T3", "S31". */
  tick: string;
  /** Descrição completa para o tooltip e a tabela: "Agosto de 2026 (parcial)". */
  label: string;
  value: number;
}

const CORES = {
  claro: {
    destaque: "var(--chart-ink)",
    contexto: "var(--chart-context)",
    contextoAtivo: "var(--chart-context-hover)",
    grade: "var(--chart-grid)",
    texto: "var(--strike-black)",
    textoFraco: "var(--strike-muted)",
  },
  escuro: {
    destaque: "var(--chart-dark-accent)",
    contexto: "var(--chart-dark-context)",
    contextoAtivo: "var(--chart-dark-context-hover)",
    grade: "var(--chart-dark-grid)",
    texto: "#ffffff",
    textoFraco: "var(--chart-dark-text)",
  },
} as const;

const TOPO = 24;
const BASE = 26;
const DIREITA = 4;
const LARGURA_MAXIMA_DA_BARRA = 24;

/**
 * Colunas de uma série no tempo, do mais antigo ao atual. O período atual (o
 * último) é a série em destaque; os anteriores são contexto, em cinza. Valor
 * escrito no atual e no maior; os demais aparecem no tooltip (mouse, toque ou
 * teclado) e na tabela logo abaixo. Desenhado na largura real do contêiner,
 * então o texto tem o mesmo tamanho no computador e no celular.
 */
export function ColumnChart({
  points,
  formato,
  ariaLabel,
  tema = "claro",
  altura = 200,
  tabela = true,
}: {
  points: PontoDeColuna[];
  formato: Formato;
  ariaLabel: string;
  tema?: "claro" | "escuro";
  altura?: number;
  /** Mostra "Ver valores" com a tabela equivalente ao gráfico. */
  tabela?: boolean;
}) {
  const { ref, largura } = useLargura<HTMLDivElement>(560);
  const [ativo, setAtivo] = useState<number | null>(null);
  const cores = CORES[tema];

  if (points.length === 0) {
    return (
      <p className="text-sm" style={{ color: cores.textoFraco }}>
        Sem dados no período.
      </p>
    );
  }

  // Todas as colunas em zero: mensagem no lugar de barras invisíveis e eixos vazios.
  if (points.every((p) => p.value === 0)) {
    return (
      <div
        className="flex min-h-[120px] items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center"
        style={{ borderColor: cores.grade }}
      >
        <p className="text-sm font-bold uppercase tracking-wide" style={{ color: cores.textoFraco }}>
          Nenhum valor neste período ainda.
        </p>
      </div>
    );
  }

  const maior = Math.max(...points.map((p) => p.value), 0);
  const teto = tetoRedondo(maior);
  const marcas = [0, teto / 2, teto];
  const rotulosDoEixo = marcas.map((m) => formatarCompacto(formato, m));
  const esquerda = Math.max(...rotulosDoEixo.map((r) => r.length)) * 6.2 + 10;

  const larguraDoPlot = Math.max(largura - esquerda - DIREITA, 40);
  const linhaDeBase = altura - BASE;
  const alturaDoPlot = linhaDeBase - TOPO;
  const fatia = larguraDoPlot / points.length;
  const larguraDaBarra = Math.max(Math.min(LARGURA_MAXIMA_DA_BARRA, fatia * 0.6), 4);
  const ultimo = points.length - 1;
  const indiceDoMaior = points.reduce((melhor, p, i) => (p.value > points[melhor].value ? i : melhor), 0);
  // Com pouco espaço, o eixo mostra um rótulo sim, outro não (sempre o atual).
  const passoDoEixo = fatia < 34 ? 2 : 1;

  const y = (valor: number) => linhaDeBase - (valor / teto) * alturaDoPlot;
  const centro = (i: number) => esquerda + i * fatia + fatia / 2;

  const pontoAtivo = ativo !== null ? points[ativo] : null;
  const xDoTooltip = ativo !== null ? Math.min(Math.max(centro(ativo), 70), largura - 70) : 0;
  const yDoTooltip = ativo !== null ? y(points[ativo].value) - 10 : 0;

  return (
    <div>
      <div ref={ref} className="relative w-full min-w-0" onPointerLeave={() => setAtivo(null)}>
        <svg
          // 100% de largura (e não a medida em px): assim o SVG nunca alarga a
          // grade em volta antes da primeira medição; medido, a escala fica 1:1.
          width="100%"
          height={altura}
          viewBox={`0 0 ${largura} ${altura}`}
          className="block"
          role="group"
          aria-label={ariaLabel}
        >
          {marcas.map((marca, i) => (
            <g key={marca}>
              <line
                x1={esquerda}
                x2={largura - DIREITA}
                y1={y(marca)}
                y2={y(marca)}
                stroke={cores.grade}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={esquerda - 8}
                y={y(marca) + 4}
                textAnchor="end"
                fontSize={11}
                style={{ fill: cores.textoFraco, fontVariantNumeric: "tabular-nums" }}
              >
                {rotulosDoEixo[i]}
              </text>
            </g>
          ))}

          {points.map((ponto, i) => {
            const x = centro(i) - larguraDaBarra / 2;
            const topo = y(ponto.value);
            const alturaDaBarra = linhaDeBase - topo;
            const destaque = i === ultimo;
            const cor = destaque ? cores.destaque : ativo === i ? cores.contextoAtivo : cores.contexto;
            const raio = Math.min(4, alturaDaBarra, larguraDaBarra / 2);
            const barra =
              alturaDaBarra > 0
                ? `M${x},${linhaDeBase} V${topo + raio} Q${x},${topo} ${x + raio},${topo} H${x + larguraDaBarra - raio} Q${x + larguraDaBarra},${topo} ${x + larguraDaBarra},${topo + raio} V${linhaDeBase} Z`
                : null;
            const escreverValor = destaque || (i === indiceDoMaior && ponto.value > 0);
            return (
              <g key={ponto.key}>
                {barra && <path d={barra} fill={cor} />}
                {escreverValor && ativo !== i && (
                  <text
                    x={centro(i)}
                    y={topo - 7}
                    textAnchor="middle"
                    fontSize={destaque ? 12 : 11}
                    fontWeight={destaque ? 700 : 500}
                    style={{ fill: destaque ? cores.texto : cores.textoFraco }}
                  >
                    {formatarCompacto(formato, ponto.value)}
                  </text>
                )}
                {(i % passoDoEixo === (ultimo % passoDoEixo) || i === ultimo) && (
                  <text
                    x={centro(i)}
                    y={altura - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={destaque ? 600 : 400}
                    style={{ fill: destaque ? cores.texto : cores.textoFraco }}
                  >
                    {ponto.tick}
                  </text>
                )}
                {/* Área de toque: a fatia inteira, maior que a barra. */}
                <rect
                  x={esquerda + i * fatia}
                  y={TOPO - 8}
                  width={fatia}
                  height={linhaDeBase - TOPO + 8}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${ponto.label}: ${formatar(formato, ponto.value)}`}
                  className="cursor-default outline-none"
                  onPointerEnter={() => setAtivo(i)}
                  onFocus={() => setAtivo(i)}
                  onBlur={() => setAtivo(null)}
                />
              </g>
            );
          })}
          <line
            x1={esquerda}
            x2={largura - DIREITA}
            y1={linhaDeBase}
            y2={linhaDeBase}
            stroke={cores.grade}
            strokeWidth={1}
            shapeRendering="crispEdges"
          />
          {ativo !== null && (
            <rect
              x={esquerda + ativo * fatia + 1}
              y={TOPO - 8}
              width={fatia - 2}
              height={linhaDeBase - TOPO + 8}
              fill="none"
              stroke={cores.textoFraco}
              strokeOpacity={0.35}
              rx={4}
              pointerEvents="none"
            />
          )}
        </svg>

        {pontoAtivo && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md px-3 py-2 text-xs shadow-md ${
              tema === "escuro" ? "bg-[#2b2b2b] text-white" : "border border-strike-border bg-strike-white text-strike-black"
            }`}
            style={{ left: xDoTooltip, top: yDoTooltip }}
          >
            <div className="text-sm font-bold">{formatar(formato, pontoAtivo.value)}</div>
            <div style={{ color: cores.textoFraco }}>{pontoAtivo.label}</div>
          </div>
        )}
      </div>

      {tabela && (
        <details className="mt-2 text-xs" style={{ color: cores.textoFraco }}>
          <summary className="cursor-pointer select-none">Ver valores</summary>
          <table className="mt-2 w-full max-w-sm border-collapse">
            <tbody>
              {[...points].reverse().map((ponto) => (
                <tr key={ponto.key} className="border-t" style={{ borderColor: cores.grade }}>
                  <td className="py-1 pr-4">{ponto.label}</td>
                  <td className="py-1 text-right tabular-nums" style={{ color: cores.texto }}>
                    {formatar(formato, ponto.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}
