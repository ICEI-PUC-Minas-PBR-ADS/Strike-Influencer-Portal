import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { pageWindow, type PageInfo } from "@/lib/shared/pagination";

const botao = "inline-flex min-w-9 items-center justify-center rounded-md border px-3 py-1.5 text-sm";
const botaoLink = cx(botao, "border-strike-border bg-strike-white text-strike-black hover:bg-strike-yellow/20");
const botaoAtual = cx(botao, "border-strike-black bg-strike-black font-semibold text-strike-white");
const botaoDesligado = cx(botao, "border-strike-border text-strike-muted opacity-50");

/**
 * Navegação entre páginas (FE-08): links estilizados como botões (não botão
 * dentro de link), preservando os demais parâmetros da URL. Some quando há
 * uma página só.
 */
export function Pagination({
  pagina,
  basePath,
  params,
}: {
  pagina: PageInfo;
  basePath: string;
  /** Demais parâmetros da URL a preservar (filtros, ordenação); `page` é substituído. */
  params: Record<string, string | undefined>;
}) {
  const { page, totalPages, totalItems } = pagina;
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const query = new URLSearchParams();
    for (const [chave, valor] of Object.entries(params)) {
      if (valor) query.set(chave, valor);
    }
    query.set("page", String(p));
    return `${basePath}?${query.toString()}`;
  };

  return (
    <nav aria-label="Paginação" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-strike-muted">
        {`Página ${page} de ${totalPages} · ${totalItems} registro${totalItems === 1 ? "" : "s"}`}
      </p>
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {page > 1 ? (
            <Link href={href(page - 1)} className={botaoLink} rel="prev">
              Anterior
            </Link>
          ) : (
            <span className={botaoDesligado} aria-disabled="true">
              Anterior
            </span>
          )}
        </li>
        {pageWindow(page, totalPages).map((p, i) =>
          p === null ? (
            <li key={`salto-${i}`} aria-hidden="true" className="px-1 text-strike-muted">
              …
            </li>
          ) : (
            <li key={p}>
              {p === page ? (
                <span className={botaoAtual} aria-current="page">
                  {p}
                </span>
              ) : (
                <Link href={href(p)} className={botaoLink} aria-label={`Página ${p}`}>
                  {p}
                </Link>
              )}
            </li>
          ),
        )}
        <li>
          {page < totalPages ? (
            <Link href={href(page + 1)} className={botaoLink} rel="next">
              Próxima
            </Link>
          ) : (
            <span className={botaoDesligado} aria-disabled="true">
              Próxima
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}
