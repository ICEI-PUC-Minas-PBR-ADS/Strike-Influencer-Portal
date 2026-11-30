import { prisma } from "@/lib/prisma";
import { listAllProducts } from "@/lib/shopify/client";
import { mapShopifyProduct } from "@/lib/shopify/mapProduct";

/** Sincroniza o catálogo: mapper puro em mapProduct.ts, persistência aqui (AR-04). */
export async function syncProducts(): Promise<{ upserted: number; skipped: number }> {
  const products = await listAllProducts();
  let upserted = 0;
  let skipped = 0;

  for (const node of products) {
    const product = mapShopifyProduct(node);
    if (!product) {
      skipped += 1;
      continue;
    }
    const { shopifyGid, ...dados } = product;
    await prisma.product.upsert({
      where: { shopifyGid },
      create: product,
      update: { ...dados, syncedAt: new Date() },
    });
    upserted += 1;
  }

  return { upserted, skipped };
}
