/**
 * Desempenho por modelo (FT-01c): função pura que junta as vendas por item
 * de pedido com os vídeos por modelo. Sem Prisma nem `next/*`; a leitura do
 * banco fica em products/queries.ts.
 *
 * Definições (seção 10 da spec, padrão até o grupo decidir): modelo = produto
 * do catálogo somando variações; venda = item de pedido do cupom do
 * influenciador com o mesmo critério de status das "Vendas"; vídeo = conteúdo
 * do tipo reel; conteúdo conta independentemente de conferido.
 */

/** Soma de itens vendidos com o mesmo título (todas as variações juntas). */
export interface SalesByModel {
  title: string;
  units: number;
  /** Soma de quantidade × valor unitário dos itens — NÃO é o total do pedido. */
  itemsValue: number;
}

/** Vídeos por modelo; `productId` nulo = conteúdo registrado sem modelo. */
export interface VideosByModel {
  productId: string | null;
  title: string | null;
  videos: number;
}

export interface ProductPerformanceRow {
  /** Chave estável para a tela (título normalizado, ou "sem-modelo"). */
  key: string;
  /** Nulo = "Sem modelo informado". */
  title: string | null;
  units: number;
  itemsValue: number;
  videos: number;
}

export const SEM_MODELO_KEY = "sem-modelo";

/**
 * Itens de pedido não trazem o id do produto do catálogo (a Yampi manda SKU e
 * título; o catálogo vem do Shopify sem SKU), então o encontro entre vendas e
 * vídeos é pelo TÍTULO normalizado — o "plano B" previsto na spec. Caso sem
 * correspondência fica registrado como linha própria, nunca some.
 */
export function normalizeModelKey(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function buildProductPerformance(
  sales: SalesByModel[],
  videos: VideosByModel[],
): ProductPerformanceRow[] {
  const rows = new Map<string, ProductPerformanceRow>();

  for (const sale of sales) {
    const key = normalizeModelKey(sale.title);
    const row = rows.get(key) ?? { key, title: sale.title, units: 0, itemsValue: 0, videos: 0 };
    row.units += sale.units;
    row.itemsValue += sale.itemsValue;
    rows.set(key, row);
  }

  for (const video of videos) {
    const key = video.productId === null || video.title === null ? SEM_MODELO_KEY : normalizeModelKey(video.title);
    const row = rows.get(key) ?? {
      key,
      title: key === SEM_MODELO_KEY ? null : video.title,
      units: 0,
      itemsValue: 0,
      videos: 0,
    };
    row.videos += video.videos;
    rows.set(key, row);
  }

  return [...rows.values()].sort((a, b) => {
    if (b.units !== a.units) return b.units - a.units;
    if (b.itemsValue !== a.itemsValue) return b.itemsValue - a.itemsValue;
    // "Sem modelo informado" por último entre os empates.
    if (a.title === null) return 1;
    if (b.title === null) return -1;
    return a.title.localeCompare(b.title, "pt-BR");
  });
}

/** Totais da tabela, para conferir com os pedidos do período. */
export function sumProductPerformance(rows: ProductPerformanceRow[]): { units: number; itemsValue: number; videos: number } {
  return rows.reduce(
    (acc, row) => ({ units: acc.units + row.units, itemsValue: acc.itemsValue + row.itemsValue, videos: acc.videos + row.videos }),
    { units: 0, itemsValue: 0, videos: 0 },
  );
}
