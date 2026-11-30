/** Custo de um envio: frete mais a soma de quantidade × custo unitário de cada item. */
export interface ShipmentInvestment {
  itemsCost: number;
  shippingFee: number;
  total: number;
}

interface ShipmentCostSource {
  shippingFee: { toString(): string } | number;
  items: Array<{ quantity: number; unitCost: { toString(): string } | number }>;
}

/** Aceita valores `Decimal` do Prisma ou números já convertidos. */
export function computeShipmentInvestment(shipment: ShipmentCostSource): ShipmentInvestment {
  const itemsCost = shipment.items.reduce((sum, item) => sum + item.quantity * Number(item.unitCost), 0);
  const shippingFee = Number(shipment.shippingFee);
  return { itemsCost, shippingFee, total: itemsCost + shippingFee };
}
