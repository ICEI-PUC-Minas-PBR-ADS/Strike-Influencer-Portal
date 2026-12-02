"use client";

import { type KeyboardEvent, useState } from "react";
import { type Formato, formatar, formatarCompacto, tetoRedondo } from "./formatos";
import { useLargura } from "./useLargura";

const CORES = {
  claro: {
    superficie: "var(--strike-white)",
    serie: "var(--chart-ink)",
    contexto: "var(--chart-context)",
    grade: "var(--chart-grid)",
    texto: "var(--strike-black)",
    textoFraco: "var(--strike-muted)",
  },
  escuro: {
    superficie: "var(--chart-dark-surface)",
    serie: "var(--chart-dark-accent)",
    contexto: "var(--chart-dark-context)",
    grade: "var(--chart-dark-grid)",
    texto: "#ffffff",
    textoFraco: "var(--chart-dark-text)",
  },
} as const;

const TOPO = 18;
const BASE = 26;
const DIREITA = 14;

/**
 * Acumulado do mês, dia a dia: o mês atual (até hoje) em destaque, o mês
 * anterior em cinza como referência e, havendo, a meta como uma linha fina.
 * Um eixo só (R$). A mira vertical acompanha o dedo, o mouse ou as setas do
 * teclado e mostra os dois meses naquele dia; a tabela "Ver valores por dia"
 * tem tudo sem precisar de mira.
 */
export function CumulativeLineChart({
  atual,
  anterior,
  diasNoMes,
  meta,
  nomeAtual,
  nomeAnterior,
  formato,
  ariaLabel,
  tema = "escuro",
  altura = 220,
}: {
  /** Acumulado por dia do mês atual, do dia 1 até hoje. */
  atual: number[];
  /** Acumulado por dia do mês anterior, inteiro. */
  anterior: number[];
  diasNoMes: number;
  meta: number | null;
  nomeAtual: string;
  nomeAnterior: string;
  formato: Formato;
  ariaLabel: string;
  tema?: "claro" | "escuro";
  altura?: number;
}) {
  const { ref, largura } = useLargura<HTMLDivElement>(640);
  const [dia, setDia] = useState<number | null>(null);
  const cores = CORES[tema];

  // Sem venda nenhuma (nem no mês anterior) e sem meta: uma mensagem no lugar
  // de eixos vazios marcando R$ 0,5 e R$ 1.
  if (!meta && atual.every((v) => v === 0) && anterior.every((v) => v === 0)) {
    return (
      <div
        ref={ref}
        className="flex min-h-[160px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-4 py-8 text-center"
        style={{ borderColor: cores.grade }}
      >
        <p className="text-base font-extrabold uppercase tracking-wide" style={{ color: cores.texto }}>
          {`Nenhuma venda com cupom em ${nomeAtual} ainda.`}
        </p>
        <p className="text-sm" style={{ color: cores.textoFraco }}>
          O gráfico aparece com a primeira venda do mês.
        </p>
      </div>
    );
  }

  const totalDeDias = Math.max(diasNoMes, anterior.length, atual.length, 2);
  const maior = Math.max(0, ...atual, ...anterior, meta ?? 0);
  const teto = tetoRedondo(maior);
  const marcas = [0, teto / 2, teto];
  const rotulosDoEixo = marcas.map((m) => formatarCompacto(formato, m));
  const esquerda = Math.max(...rotulosDoEixo.map((r) => r.length)) * 6.2 + 10;
  const larguraDoPlot = Math.max(largura - esquerda - DIREITA, 40);
  const linhaDeBase = altura - BASE;
  const alturaDoPlot = linhaDeBase - TOPO;

  const x = (i: number) => esquerda + (i / (totalDeDias - 1)) * larguraDoPlot;
  const y = (valor: number) => linhaDeBase - (valor / teto) * alturaDoPlot;
  const caminho = (serie: number[]) => serie.map((v, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(v)}`).join(" ");

  const ultimoDia = atual.length - 1;
  const area =
    atual.length > 1 ? `${caminho(atual)} L${x(ultimoDia)},${linhaDeBase} L${x(0)},${linhaDeBase} Z` : null;
  const diasDoEixo = Array.from(new Set([0, 7, 14, 21, totalDeDias - 1])).filter((i) => i < totalDeDias);

  function diaPeloPonteiro(clientX: number, elemento: SVGRectElement) {
    const caixa = elemento.getBoundingClientRect();
    const relativo = (clientX - caixa.left) / caixa.width;
    return Math.min(totalDeDias - 1, Math.max(0, Math.round(relativo * (totalDeDias - 1))));
  }

  function teclado(evento: KeyboardEvent<SVGRectElement>) {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
    evento.preventDefault();
    const passo = evento.key === "ArrowLeft" ? -1 : 1;
    setDia((atualDia) => Math.min(totalDeDias - 1, Math.max(0, (atualDia ?? ultimoDia) + passo)));
  }

  const valorAtual = dia !== null ? atual[dia] : undefined;
  const valorAnterior = dia !== null ? anterior[dia] : undefined;
  const xDoTooltip = dia !== null ? Math.min(Math.max(x(dia), 90), largura - 90) : 0;
  const fimDoAtual = ultimoDia >= 0 ? { x: x(ultimoDia), y: y(atual[ultimoDia]), valor: atual[ultimoDia] } : null;

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs" style={{ color: cores.textoFraco }}>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-[2px] w-4 rounded-full" style={{ background: cores.serie }} />
          <span>{`${nomeAtual}, até hoje`}</span>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-[2px] w-4 rounded-full" style={{ background: cores.contexto }} />
          <span>{nomeAnterior}</span>
        </li>
        {meta !== null && meta > 0 && (
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-px w-4" style={{ background: cores.textoFraco }} />
            <span>meta somada</span>
          </li>
        )}
      </ul>

      <div ref={ref} className="relative w-full min-w-0">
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
          {diasDoEixo.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={altura - 8}
              textAnchor={i === 0 ? "start" : i === totalDeDias - 1 ? "end" : "middle"}
              fontSize={11}
              style={{ fill: cores.textoFraco }}
            >
              {`dia ${i + 1}`}
            </text>
          ))}

          {meta !== null && meta > 0 && (
            <g>
              <line
                x1={esquerda}
                x2={largura - DIREITA}
                y1={y(meta)}
                y2={y(meta)}
                stroke={cores.textoFraco}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text x={esquerda + 4} y={y(meta) - 6} fontSize={11} style={{ fill: cores.textoFraco }}>
                {`Meta somada ${formatarCompacto(formato, meta)}`}
              </text>
            </g>
          )}

          {anterior.length > 1 && (
            <path
              d={caminho(anterior)}
              fill="none"
              stroke={cores.contexto}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}
          {area && <path d={area} fill={cores.serie} fillOpacity={0.1} />}
          {atual.length > 1 && (
            <path
              d={caminho(atual)}
              fill="none"
              stroke={cores.serie}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {fimDoAtual && dia === null && (
            <g>
              <circle cx={fimDoAtual.x} cy={fimDoAtual.y} r={4} fill={cores.serie} stroke={cores.superficie} strokeWidth={2} />
              <text
                x={fimDoAtual.x > largura - 110 ? fimDoAtual.x - 10 : fimDoAtual.x + 10}
                y={fimDoAtual.y - 8}
                textAnchor={fimDoAtual.x > largura - 110 ? "end" : "start"}
                fontSize={12}
                fontWeight={700}
                style={{ fill: cores.texto }}
              >
                {formatarCompacto(formato, fimDoAtual.valor)}
              </text>
            </g>
          )}

          {dia !== null && (
            <g pointerEvents="none">
              <line
                x1={x(dia)}
                x2={x(dia)}
                y1={TOPO}
                y2={linhaDeBase}
                stroke={cores.textoFraco}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              {valorAnterior !== undefined && (
                <circle cx={x(dia)} cy={y(valorAnterior)} r={4} fill={cores.contexto} stroke={cores.superficie} strokeWidth={2} />
              )}
              {valorAtual !== undefined && (
                <circle cx={x(dia)} cy={y(valorAtual)} r={4} fill={cores.serie} stroke={cores.superficie} strokeWidth={2} />
              )}
            </g>
          )}

          <rect
            x={esquerda}
            y={TOPO}
            width={larguraDoPlot}
            height={alturaDoPlot}
            fill="transparent"
            tabIndex={0}
            aria-label={`${ariaLabel}. Use as setas para ver cada dia.`}
            // O contorno amarelo de foco vem do estilo global (:focus-visible).
            className="cursor-crosshair"
            onPointerMove={(e) => setDia(diaPeloPonteiro(e.clientX, e.currentTarget))}
            onPointerDown={(e) => setDia(diaPeloPonteiro(e.clientX, e.currentTarget))}
            onPointerLeave={() => setDia(null)}
            onFocus={() => setDia(ultimoDia >= 0 ? ultimoDia : 0)}
            onBlur={() => setDia(null)}
            onKeyDown={teclado}
          />
        </svg>

        {dia !== null && (
          <div
            role="status"
            className={`pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-md px-3 py-2 text-xs shadow-md ${
              tema === "escuro" ? "bg-[#2b2b2b] text-white" : "border border-strike-border bg-strike-white text-strike-black"
            }`}
            style={{ left: xDoTooltip }}
          >
            <div className="mb-1" style={{ color: cores.textoFraco }}>{`Dia ${dia + 1}`}</div>
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-[2px] w-3 rounded-full" style={{ background: cores.serie }} />
              <span className="text-sm font-bold">
                {valorAtual !== undefined ? formatar(formato, valorAtual) : "ainda não chegou"}
              </span>
              <span style={{ color: cores.textoFraco }}>{nomeAtual}</span>
            </div>
            {valorAnterior !== undefined && (
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-[2px] w-3 rounded-full" style={{ background: cores.contexto }} />
                <span className="font-semibold">{formatar(formato, valorAnterior)}</span>
                <span style={{ color: cores.textoFraco }}>{nomeAnterior}</span>
              </div>
            )}
          </div>
        )}
      </div>

      <details className="mt-2 text-xs" style={{ color: cores.textoFraco }}>
        <summary className="cursor-pointer select-none">Ver valores por dia</summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <table className="w-full max-w-md border-collapse">
            <thead>
              <tr className="text-left">
                <th className="py-1 pr-4 font-medium">Dia</th>
                <th className="py-1 pr-4 text-right font-medium">{nomeAtual}</th>
                <th className="py-1 text-right font-medium">{nomeAnterior}</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: totalDeDias }, (_, i) => (
                <tr key={i} className="border-t" style={{ borderColor: cores.grade }}>
                  <td className="py-1 pr-4">{i + 1}</td>
                  <td className="py-1 pr-4 text-right tabular-nums" style={{ color: cores.texto }}>
                    {atual[i] !== undefined ? formatar(formato, atual[i]) : "—"}
                  </td>
                  <td className="py-1 text-right tabular-nums">
                    {anterior[i] !== undefined ? formatar(formato, anterior[i]) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
