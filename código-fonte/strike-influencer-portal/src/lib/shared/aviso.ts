/** Acrescenta ?ok=<codigo> a um destino de redirect, preservando a query
 * existente. O Toast (FE-04) mapeia o codigo para a mensagem; texto livre
 * nunca viaja pela URL. */
export function comAviso(destino: string, ok: string): string {
  return destino.includes("?") ? `${destino}&ok=${ok}` : `${destino}?ok=${ok}`;
}
