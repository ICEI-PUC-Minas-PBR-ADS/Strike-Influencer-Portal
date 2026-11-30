import { z } from "zod";
import { normalizarEntradaDeEmail } from "@/lib/auth/normalizarEmail";

/**
 * Schema de e-mail de formulário: normaliza (bordas e minúsculas) ANTES de
 * validar o formato, para " Ana@X.com" ser aceito e gravado como "ana@x.com".
 * Usar sempre este schema para e-mail de influenciador ou de admin.
 */
export function emailSchema(tamanhoMaximo = 254) {
  return z.preprocess(normalizarEntradaDeEmail, z.email().max(tamanhoMaximo));
}
