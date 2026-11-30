import { getProductCostPerItem, type ProductNode } from "@/lib/shopify/client";

/** Produto do catálogo já no formato da tabela `Product`. */
export interface CatalogProduct {
  shopifyGid: string;
  handle: string;
  title: string;
  imageUrl: string | null;
  onlineStoreUrl: string;
  costPerItem: number | null;
}

/**
 * Mapper puro (AR-04, mesma separação da Yampi): nó do GraphQL do Shopify →
 * produto interno. Devolve null para produto não publicado na loja on-line
 * (sem `onlineStoreUrl` não há para onde um link UTM apontar).
 */
export function mapShopifyProduct(product: ProductNode): CatalogProduct | null {
  if (!product.onlineStoreUrl) return null;
  return {
    shopifyGid: product.id,
    handle: product.handle,
    title: product.title,
    imageUrl: product.featuredImage?.url ?? null,
    onlineStoreUrl: product.onlineStoreUrl,
    costPerItem: getProductCostPerItem(product),
  };
}
