import Link from "next/link";
import type { ContentTypeValue } from "@/lib/content/labels";
import { CONTENT_TYPE_LABELS } from "@/lib/content/labels";
import {
  TIPOS_DO_MAIS_PESADO,
  formatarPontos,
  nomeDoMes,
  pontosDoTipo,
  proximoPasso,
  resumoPorTipo,
  type CargaDoMes,
  type SituacaoDoNivel,
} from "@/lib/merito/regras";
import { BarraDeCarga, type TemaDaBarra } from "@/components/merito/BarraDeCarga";

/** Texto do leitor de tela para a barra: "14 pts: 2 reels, 3 posts e 2 stories". */
export function rotuloDaBarra(carga: CargaDoMes): string {
  const resumo = resumoPorTipo(carga.contagem);
  return `Carga de ${nomeDoMes(carga.mes, false)}: ${formatarPontos(carga.pontos)}${resumo ? `, ${resumo}` : ", nenhum conteúdo conferido ainda"}.`;
}

const TONS: Record<TemaDaBarra, { trilho: string; barra: string; texto: string }> = {
  noite: { trilho: "bg-white/12", barra: "bg-strike-yellow", texto: "text-white/70" },
  carga: { trilho: "bg-strike-night/15", barra: "bg-strike-night", texto: "text-strike-night/75" },
  claro: { trilho: "bg-chart-grid", barra: "bg-strike-black", texto: "text-strike-muted" },
};

/** Barra fina do caminho entre o nível atual e o próximo, com os dois nomes nas pontas. */
export function ProgressoDoNivel({ nivel, tema }: { nivel: SituacaoDoNivel; tema: TemaDaBarra }) {
  const tom = TONS[tema];
  const pct = Math.round(Math.min(Math.max(nivel.progresso, 0), 1) * 100);
  return (
    <div>
      <div className={`mb-1.5 flex items-baseline justify-between gap-3 text-xs font-semibold ${tom.texto}`}>
        <span>{nivel.atual.nome}</span>
        <span>
          {nivel.proximo ? `${nivel.proximo.nome} em ${formatarPontos(nivel.proximo.minimo)}` : "Topo da escada"}
        </span>
      </div>
      <div
        className={`h-2.5 w-full overflow-hidden rounded-full ${tom.trilho}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={nivel.proximo ? `Caminho até ${nivel.proximo.nome}` : "Topo da escada de níveis"}
      >
        <div className={`progresso-carga h-full rounded-full ${tom.barra}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const ALTURA_DO_ICONE: Record<ContentTypeValue, number> = { REEL: 16, POST: 12, STORY: 8 };

/** Anilha em miniatura, para legendas e para a linha do tempo. */
export function IconeDeAnilha({
  type,
  pendente = false,
  cor = "currentColor",
}: {
  type: ContentTypeValue;
  pendente?: boolean;
  cor?: string;
}) {
  const altura = ALTURA_DO_ICONE[type];
  return (
    <svg viewBox="0 0 8 16" width={8} height={16} aria-hidden="true" className="shrink-0">
      <rect
        x={1}
        y={(16 - altura) / 2}
        width={6}
        height={altura}
        rx={1.5}
        fill={pendente ? "none" : cor}
        stroke={pendente ? cor : "none"}
        strokeWidth={pendente ? 1.2 : 0}
        strokeDasharray={pendente ? "2 1.5" : undefined}
      />
    </svg>
  );
}

/** Quanto vale cada anilha, na ordem em que entram na barra. */
export function LegendaDasAnilhas({
  className,
  cor,
  mostrarVazada = false,
}: {
  className?: string;
  /** Cor das anilhas da legenda (a mesma da barra); sem ela, a cor do texto. */
  cor?: string;
  mostrarVazada?: boolean;
}) {
  return (
    <ul className={`flex flex-wrap items-center gap-x-5 gap-y-1 text-xs ${className ?? ""}`}>
      {TIPOS_DO_MAIS_PESADO.map((type) => (
        <li key={type} className="flex items-center gap-1.5">
          <IconeDeAnilha type={type} cor={cor} />
          {`${CONTENT_TYPE_LABELS[type]} vale ${formatarPontos(pontosDoTipo(type))}`}
        </li>
      ))}
      {mostrarVazada && (
        <li className="flex items-center gap-1.5">
          <IconeDeAnilha type="POST" pendente cor={cor} />
          Vazada: aguardando conferência
        </li>
      )}
    </ul>
  );
}

/**
 * Faixa âmbar do Painel do influenciador: a carga do mês numa olhada, com o
 * próximo passo e o caminho para a página Conquistas. É a primeira coisa
 * depois do cupom, para o conteúdo nunca ficar escondido atrás das vendas.
 */
export function FaixaDeCarga({ carga }: { carga: CargaDoMes }) {
  const { nivel } = carga;
  return (
    <section className="mb-8 rounded-xl bg-strike-yellow p-5 text-strike-night sm:p-6" aria-labelledby="sua-carga">
      <div className="grid items-center gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8">
        <div>
          <h2 id="sua-carga" className="text-sm">
            {`Sua carga de ${nomeDoMes(carga.mes, false)}`}
          </h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-2">
            <span className="text-6xl font-extrabold leading-none tracking-tight">{carga.pontos}</span>
            <span className="text-lg font-bold">{carga.pontos === 1 ? "pt" : "pts"}</span>
            <span className="rounded-full bg-strike-night px-3 py-1 text-xs font-bold text-strike-yellow">
              {nivel.atual.nome}
            </span>
          </p>
          <p className="mt-3 max-w-md text-sm font-medium">{proximoPasso(carga)}</p>
        </div>
        <BarraDeCarga anilhas={carga.anilhas} tema="carga" rotulo={rotuloDaBarra(carga)} className="h-auto w-full" />
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-[220px] flex-1">
          <ProgressoDoNivel nivel={nivel} tema="carga" />
        </div>
        <Link
          href="/dashboard/conquistas"
          className="inline-flex min-h-11 items-center rounded-md bg-strike-night px-4 text-sm font-bold text-strike-white hover:bg-strike-black focus-visible:outline-strike-night"
        >
          Ver suas conquistas
        </Link>
      </div>
    </section>
  );
}
