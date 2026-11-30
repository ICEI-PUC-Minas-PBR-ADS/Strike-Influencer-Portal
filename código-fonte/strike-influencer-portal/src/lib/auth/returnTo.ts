/**
 * Lê o campo oculto `returnTo` de um formulário e só o aceita se for um caminho
 * interno começando com o prefixo esperado (ex.: "/admin/"). Qualquer outra coisa
 * cai no destino padrão, evitando redirecionamento para fora do site.
 */
export function resolveReturnTo(value: FormDataEntryValue | null, prefix: string, fallback: string): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith(prefix) || value.startsWith("//") || value.includes("://")) return fallback;
  return value;
}
