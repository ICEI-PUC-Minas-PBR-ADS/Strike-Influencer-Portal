import { formatDateBR } from "@/lib/shared/format";

interface DescribableShipment {
  shippedAt: Date;
  collection: { name: string } | null;
  items: Array<{ quantity: number; product: { title: string } }>;
}

/** Texto curto que identifica um envio, ex.: "12/08/2026 · Verão 26 · 2× Camiseta, 1× Boné". */
export function describeShipment(shipment: DescribableShipment, maxItems = 2): string {
  const parts = [formatDateBR(shipment.shippedAt)];
  if (shipment.collection) parts.push(shipment.collection.name);
  const items = shipment.items.map((item) => `${item.quantity}× ${item.product.title}`);
  if (items.length > 0) {
    const shown = items.slice(0, maxItems).join(", ");
    parts.push(items.length > maxItems ? `${shown} e mais ${items.length - maxItems}` : shown);
  }
  return parts.join(" · ");
}
