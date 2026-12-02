import Link from "next/link";

export interface LinhaDeRanking {
  id: string;
  nome: string;
  valor: number;
  valorFormatado: string;
  detalhe?: string;
  href?: string;
}

/**
 * Ranking em barras horizontais: uma série, uma cor (tinta), valor escrito
 * na ponta. As barras são relativas ao primeiro colocado. Feito em HTML para o
 * nome quebrar linha no celular em vez de ser cortado.
 */
export function RankBars({ linhas, vazio }: { linhas: LinhaDeRanking[]; vazio: string }) {
  if (linhas.length === 0) return <p className="text-sm text-strike-muted">{vazio}</p>;
  const maior = Math.max(...linhas.map((l) => l.valor), 1);
  return (
    <ol className="space-y-4">
      {linhas.map((linha, i) => (
        <li key={linha.id}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0">
              <span className="mr-2 text-strike-muted tabular-nums">{i + 1}</span>
              {linha.href ? (
                <Link href={linha.href} className="font-medium hover:underline hover:decoration-strike-yellow hover:decoration-2">
                  {linha.nome}
                </Link>
              ) : (
                <span className="font-medium">{linha.nome}</span>
              )}
              {linha.detalhe && <span className="ml-2 text-xs text-strike-muted">{linha.detalhe}</span>}
            </span>
            <span className="shrink-0 font-semibold">{linha.valorFormatado}</span>
          </div>
          <div className="h-2 w-full" aria-hidden="true">
            <div
              className="h-full rounded-r bg-chart-ink"
              style={{ width: `${Math.max((linha.valor / maior) * 100, linha.valor > 0 ? 1.5 : 0)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
