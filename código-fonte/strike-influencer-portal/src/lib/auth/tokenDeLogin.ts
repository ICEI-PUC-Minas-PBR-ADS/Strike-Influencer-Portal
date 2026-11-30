import { createHash, randomBytes } from "node:crypto";

/**
 * Token do link de acesso por e-mail (link mágico).
 *
 * O token em si só existe no e-mail: o banco guarda apenas o SHA-256 dele
 * (LoginToken.tokenHash). Quem ler o banco ou um backup não consegue entrar.
 * SHA-256 sem sal basta aqui porque o token tem 256 bits aleatórios: não há
 * dicionário possível, ao contrário de uma senha.
 */
export function hashTokenDeLogin(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Gera um token novo (32 bytes em base64url, 43 caracteres) e o hash a gravar. */
export function gerarTokenDeLogin(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashTokenDeLogin(token) };
}

/**
 * Confere só a forma (43 caracteres base64url), antes de qualquer consulta:
 * descarta lixo e textos enormes vindos da URL ou do formulário.
 */
export function formatoDeTokenValido(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}
