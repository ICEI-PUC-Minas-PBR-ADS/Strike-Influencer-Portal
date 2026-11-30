/** Junta classes condicionais, ignorando valores falsos. */
export function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
