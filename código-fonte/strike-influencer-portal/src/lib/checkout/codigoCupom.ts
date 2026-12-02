/**
 * Comparação de códigos de cupom entre checkouts. Função pura, sem Prisma.
 *
 * A Bestfy identifica o cupom só pelo código (não há id compartilhado com a
 * Yampi), e os códigos da Strike misturam maiúsculas, minúsculas e acento
 * ("Kllegari", "barauna", "PEDRÃO"). Para o mesmo cupom ser reconhecido nas
 * duas lojas, a comparação ignora maiúsculas, acentos e espaços nas pontas.
 */
export function normalizarCodigoCupom(codigo: string): string {
  return codigo
    .normalize("NFD")
    // Depois do NFD, o acento vira um caractere separado (faixa combinante).
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

/** O cupom cujo código bate com `codigo` (pela regra acima), ou null. */
export function encontrarCupomPorCodigo<T extends { code: string }>(cupons: T[], codigo: string): T | null {
  const procurado = normalizarCodigoCupom(codigo);
  if (procurado === "") return null;
  return cupons.find((cupom) => normalizarCodigoCupom(cupom.code) === procurado) ?? null;
}
