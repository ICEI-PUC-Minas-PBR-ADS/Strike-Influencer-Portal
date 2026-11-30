/**
 * Normaliza os itens de um pedido da Yampi (FT-01a). Função pura, sem Prisma.
 *
 * O payload real dos itens ainda não foi capturado em produção (estamos em
 * modo demonstração), então o extrator tolera as duas formas que a API da
 * Yampi usa em listas (`items.data[]`, padrão dos recursos v2, e `items[]`
 * direto) e procura os campos por mais de um nome. Qualquer coisa fora
 * disso devolve lista vazia — item nunca pode derrubar a gravação do
 * pedido. Quando as credenciais reais chegarem, confirmar o formato contra
 * um pedido de verdade e apertar este extrator (ver issue FT-01a).
 */
export interface ItemNormalizado {
  /** Identificador estável dentro do pedido: id do item, ou SKU, ou posição. */
  itemKey: string;
  /** SKU/referência para ligar ao catálogo (FT-01c); null quando não veio. */
  productRef: string | null;
  /** Título como registrado no pedido (plano B de agrupamento). */
  title: string;
  quantity: number;
  unitValue: number;
}

function comoNumero(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (typeof valor === "string" && valor.trim() !== "" && Number.isFinite(Number(valor))) {
    return Number(valor);
  }
  return null;
}

function comoTexto(valor: unknown): string | null {
  if (typeof valor === "string" && valor.trim() !== "") return valor.trim();
  if (typeof valor === "number") return String(valor);
  return null;
}

export function extractYampiItems(resource: unknown): ItemNormalizado[] {
  if (typeof resource !== "object" || resource === null) return [];
  const bruto = (resource as Record<string, unknown>).items;

  let lista: unknown[];
  if (Array.isArray(bruto)) {
    lista = bruto;
  } else if (
    typeof bruto === "object" &&
    bruto !== null &&
    Array.isArray((bruto as Record<string, unknown>).data)
  ) {
    lista = (bruto as Record<string, unknown>).data as unknown[];
  } else {
    return [];
  }

  const itens: ItemNormalizado[] = [];
  lista.forEach((cru, indice) => {
    if (typeof cru !== "object" || cru === null) return;
    const item = cru as Record<string, unknown>;

    const sku =
      comoTexto(item.sku) ??
      comoTexto((item.sku as Record<string, unknown> | undefined)?.data) ??
      null;
    const id = comoTexto(item.id);
    const titulo =
      comoTexto(item.title) ??
      comoTexto(item.product_title) ??
      comoTexto(item.name) ??
      sku ??
      "Item sem título";
    const quantidade = comoNumero(item.quantity) ?? comoNumero(item.qty) ?? 1;
    const valorUnitario =
      comoNumero(item.price) ??
      comoNumero(item.value) ??
      comoNumero(item.unit_value) ??
      0;

    itens.push({
      itemKey: id ?? sku ?? `pos-${indice}`,
      productRef: sku,
      title: titulo,
      quantity: Math.max(1, Math.trunc(quantidade)),
      unitValue: valorUnitario,
    });
  });
  return itens;
}
