import type { CSSProperties } from "react";
import {
  ALTURA,
  CENTRO_Y,
  COLAR_X,
  LARGURA,
  PONTA_X,
  desenharBarra,
  espelhoX,
  type AnilhaPosicionada,
} from "@/lib/merito/barra";
import type { Anilha } from "@/lib/merito/regras";

/**
 * Tema pelo fundo onde a barra aparece:
 * - "noite": bloco preto de destaque (anilhas no âmbar da marca);
 * - "carga": faixa âmbar do Painel (anilhas pretas);
 * - "claro": cartão branco do admin (anilhas em tinta preta, como nos gráficos).
 */
export type TemaDaBarra = "noite" | "carga" | "claro";

const CORES: Record<TemaDaBarra, { anilha: string; vazada: string; ferro: string; manga: string; texto: string }> = {
  noite: {
    anilha: "var(--strike-yellow)",
    vazada: "var(--strike-bone)",
    ferro: "#6b6b6b",
    manga: "#9a9a9a",
    texto: "var(--strike-bone)",
  },
  carga: {
    anilha: "var(--strike-night)",
    vazada: "var(--strike-night)",
    ferro: "#3a2600",
    manga: "#5a3c00",
    texto: "var(--strike-night)",
  },
  claro: {
    anilha: "var(--strike-black)",
    vazada: "var(--strike-black)",
    ferro: "#8a8a8a",
    manga: "#b5b5b5",
    texto: "var(--strike-black)",
  },
};

const atraso = (indice: number) => ({ "--i": indice }) as CSSProperties;

function Placa({
  p,
  x,
  cores,
  lado,
}: {
  p: AnilhaPosicionada;
  x: number;
  cores: (typeof CORES)[TemaDaBarra];
  lado: "esq" | "dir";
}) {
  const { anilha } = p;
  return (
    <rect
      className={`anilha anilha-${lado}`}
      style={atraso(p.indice)}
      x={x}
      y={p.y}
      width={p.largura}
      height={p.altura}
      rx={3}
      fill={anilha.pendente ? "none" : cores.anilha}
      stroke={anilha.pendente ? cores.vazada : "none"}
      strokeWidth={anilha.pendente ? 2 : 0}
      strokeDasharray={anilha.pendente ? "5 4" : undefined}
    />
  );
}

/**
 * Barra de academia com uma anilha por conteúdo do mês (reel grande, post
 * médio, story pequeno; vazada = aguardando conferência). As anilhas entram
 * uma a uma ao abrir a tela (CSS em globals.css, desligado com "reduzir
 * movimento"). Com `interativa`, cada anilha do lado direito abre a
 * publicação; o lado esquerdo é só o espelho e fica fora do leitor de tela.
 */
export function BarraDeCarga({
  anilhas,
  tema,
  rotulo,
  interativa = false,
  className,
}: {
  anilhas: readonly Anilha[];
  tema: TemaDaBarra;
  /** Resumo em texto para o leitor de tela, ex.: "14 pontos: 2 reels, 3 posts e 2 stories". */
  rotulo: string;
  interativa?: boolean;
  className?: string;
}) {
  const cores = CORES[tema];
  const { direita, sobrando, fimX } = desenharBarra(anilhas);
  const espessuraDoEixo = 9;
  const espessuraDaManga = 20;
  const colarEsq = LARGURA - COLAR_X;

  return (
    <svg
      viewBox={`0 0 ${LARGURA} ${ALTURA}`}
      className={className}
      role={interativa ? "group" : "img"}
      aria-label={rotulo}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Eixo entre os colares, com o recartilhado no meio. */}
      <rect
        x={colarEsq}
        y={CENTRO_Y - espessuraDoEixo / 2}
        width={COLAR_X - colarEsq}
        height={espessuraDoEixo}
        rx={2}
        fill={cores.ferro}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <line
          key={i}
          x1={LARGURA / 2 - 32 + i * 8}
          x2={LARGURA / 2 - 32 + i * 8}
          y1={CENTRO_Y - espessuraDoEixo / 2}
          y2={CENTRO_Y + espessuraDoEixo / 2}
          stroke={cores.manga}
          strokeWidth={1}
          aria-hidden="true"
        />
      ))}

      {/* Mangas e colares dos dois lados. */}
      {[
        { x: LARGURA - PONTA_X, colar: colarEsq },
        { x: COLAR_X, colar: COLAR_X - 12 },
      ].map((lado, i) => (
        <g key={i} aria-hidden="true">
          <rect
            x={lado.x}
            y={CENTRO_Y - espessuraDaManga / 2}
            width={PONTA_X - COLAR_X}
            height={espessuraDaManga}
            rx={3}
            fill={cores.manga}
          />
          <rect x={lado.colar} y={CENTRO_Y - 24} width={12} height={48} rx={3} fill={cores.ferro} />
        </g>
      ))}

      {/* Lado esquerdo: espelho, decorativo. */}
      <g aria-hidden="true">
        {direita.map((p) => (
          <Placa key={`e-${p.anilha.id}`} p={p} x={espelhoX(p)} cores={cores} lado="esq" />
        ))}
      </g>

      {/* Lado direito: as anilhas de verdade. */}
      <g>
        {direita.map((p) => {
          const placa = <Placa p={p} x={p.x} cores={cores} lado="dir" />;
          if (interativa && p.anilha.url) {
            return (
              <a
                key={`d-${p.anilha.id}`}
                href={p.anilha.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${p.anilha.descricao}. Abrir publicação`}
                className="anilha-link"
              >
                <title>{p.anilha.descricao}</title>
                {placa}
              </a>
            );
          }
          return (
            <g key={`d-${p.anilha.id}`} aria-hidden={interativa ? undefined : "true"}>
              <title>{p.anilha.descricao}</title>
              {placa}
            </g>
          );
        })}
      </g>

      {sobrando > 0 && (
        <text
          x={Math.min(fimX + 4, PONTA_X - 4)}
          y={CENTRO_Y - 22}
          fill={cores.texto}
          fontSize={22}
          fontWeight={800}
          aria-hidden="true"
        >
          {`+${sobrando}`}
        </text>
      )}
    </svg>
  );
}
