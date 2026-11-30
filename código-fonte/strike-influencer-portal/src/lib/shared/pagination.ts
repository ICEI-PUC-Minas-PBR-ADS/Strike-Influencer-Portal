/** Tamanho padrão de página das listagens. */
export const PAGE_SIZE = 20;
/** Tamanho máximo do termo de busca vindo da URL. */
export const MAX_SEARCH_LENGTH = 100;

export interface PageInfo {
  page: number;
  totalPages: number;
  totalItems: number;
  skip: number;
  take: number;
}

/**
 * Página válida a partir do parâmetro da URL (FE-08): valor que não é inteiro
 * positivo vira a página 1; acima do total vira a última. Nunca lança, para
 * `?page=abc` não derrubar a tela (mesma classe de erro do TD-01).
 */
export function resolvePage(param: string | undefined, totalItems: number, pageSize = PAGE_SIZE): PageInfo {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const parsed = Number(param);
  const page = Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, totalPages) : 1;
  return { page, totalPages, totalItems, skip: (page - 1) * pageSize, take: pageSize };
}

/** Termo de busca da URL: sem espaços nas pontas e limitado; vazio vira `undefined`. */
export function resolveSearch(param: string | undefined): string | undefined {
  const q = (param ?? "").trim().slice(0, MAX_SEARCH_LENGTH);
  return q.length > 0 ? q : undefined;
}

/**
 * Páginas a exibir na navegação: a primeira, a última e as vizinhas da atual
 * (até `radius` de cada lado); `null` marca um salto (reticências).
 */
export function pageWindow(page: number, totalPages: number, radius = 2): Array<number | null> {
  const visible = new Set<number>([1, totalPages]);
  for (let p = page - radius; p <= page + radius; p++) {
    if (p >= 1 && p <= totalPages) visible.add(p);
  }
  const sorted = [...visible].sort((a, b) => a - b);
  const result: Array<number | null> = [];
  for (const [i, p] of sorted.entries()) {
    if (i > 0 && p - sorted[i - 1] > 1) result.push(null);
    result.push(p);
  }
  return result;
}
