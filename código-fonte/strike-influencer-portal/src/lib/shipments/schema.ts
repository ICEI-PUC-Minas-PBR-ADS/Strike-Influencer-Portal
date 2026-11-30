import { z } from "zod";
import { emptyToUndefined } from "@/lib/shared/forms";
import { prisma } from "@/lib/prisma";

const ShipmentFieldsSchema = z.object({
  influencerId: z.string().trim().min(1),
  collectionId: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  newCollectionName: z.preprocess(emptyToUndefined, z.string().trim().optional()),
  shippedAt: z.string().trim().min(1),
  shippingFee: z.coerce.number().min(0),
  note: z.preprocess(emptyToUndefined, z.string().trim().optional()),
});

const ItemSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1),
  unitCost: z.coerce.number().min(0),
});

export type ShipmentFields = z.infer<typeof ShipmentFieldsSchema>;
export type ShipmentItemInput = z.infer<typeof ItemSchema>;

/** Os itens chegam como três listas paralelas (`productId[]`, `quantity[]`, `unitCost[]`) montadas pelo ShipmentItemsFields. */
function parseItems(formData: FormData) {
  const productIds = formData.getAll("productId[]");
  const quantities = formData.getAll("quantity[]");
  const unitCosts = formData.getAll("unitCost[]");
  return z
    .array(ItemSchema)
    .min(1)
    .safeParse(productIds.map((productId, i) => ({ productId, quantity: quantities[i], unitCost: unitCosts[i] })));
}

/**
 * Valida o formulário de envio (campos + itens). Devolve `null` quando algo é inválido,
 * para a rota redirecionar com `?error=invalid`.
 */
export function parseShipmentForm(formData: FormData): { fields: ShipmentFields; items: ShipmentItemInput[] } | null {
  const fieldsParsed = ShipmentFieldsSchema.safeParse(Object.fromEntries(formData));
  const itemsParsed = parseItems(formData);
  if (!fieldsParsed.success || !itemsParsed.success) return null;
  return { fields: fieldsParsed.data, items: itemsParsed.data };
}

/** Uma coleção nova digitada no formulário tem prioridade sobre a escolhida no select. */
export async function resolveCollectionId(
  collectionId: string | undefined,
  newCollectionName: string | undefined,
): Promise<string | undefined> {
  if (!newCollectionName) return collectionId;
  const collection = await prisma.collection.upsert({
    where: { name: newCollectionName },
    create: { name: newCollectionName },
    update: {},
  });
  return collection.id;
}
