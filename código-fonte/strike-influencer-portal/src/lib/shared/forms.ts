/** Converte string vazia de formulário em `undefined`, para os campos opcionais do Zod. */
export const emptyToUndefined = (val: unknown) => (val === "" ? undefined : val);
