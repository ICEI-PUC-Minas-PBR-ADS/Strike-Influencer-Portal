import { cx } from "@/components/ui/cx";

/** Bloco cinza pulsante que ocupa o lugar do conteúdo enquanto carrega.
 * motion-safe: quem pede "reduzir movimento" no sistema não vê a animação. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cx("rounded-md bg-strike-border motion-safe:animate-pulse", className)}
      aria-hidden="true"
    />
  );
}

/** Esqueleto de tabela: cabeçalho + linhas, no mesmo container das tabelas reais. */
export function TableSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white p-4">
      <Skeleton className="mb-4 h-4 w-1/3" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: rows }).map((_, linha) => (
          <div key={linha} className="flex gap-4">
            {Array.from({ length: cols }).map((_, coluna) => (
              <Skeleton key={coluna} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Indicador giratório para telas sem estrutura previsível, anunciado ao leitor de tela. */
export function Spinner({ label = "Carregando…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-strike-muted">
      <span
        aria-hidden="true"
        className="h-5 w-5 rounded-full border-2 border-strike-border border-t-strike-black motion-safe:animate-spin"
      />
      <span>{label}</span>
    </div>
  );
}
