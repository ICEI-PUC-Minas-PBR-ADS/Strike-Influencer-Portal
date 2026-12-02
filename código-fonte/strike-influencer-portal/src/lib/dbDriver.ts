/**
 * Qual driver o Prisma usa para falar com o Postgres:
 *
 * - "neon": driver serverless do Neon (WebSocket/HTTP), o certo na Vercel com banco Neon;
 * - "pg": driver TCP comum, para Postgres local, em contêiner (host "db") ou de outro provedor.
 *
 * Por padrão decide pelo endereço: só hosts do Neon (*.neon.tech) usam o driver do Neon.
 * DATABASE_DRIVER=pg|neon força a escolha quando o endereço não diz (ex.: proxy na frente).
 */
export type DriverDoBanco = "neon" | "pg";

export function escolherDriverDoBanco(connectionString: string, forcado?: string): DriverDoBanco {
  if (forcado === "pg" || forcado === "neon") return forcado;
  try {
    const host = new URL(connectionString).hostname.toLowerCase();
    return host === "neon.tech" || host.endsWith(".neon.tech") ? "neon" : "pg";
  } catch {
    return "pg";
  }
}
