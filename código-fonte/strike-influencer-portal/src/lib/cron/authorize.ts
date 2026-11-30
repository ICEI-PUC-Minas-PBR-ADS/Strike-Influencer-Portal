import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";

/**
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically when
 * CRON_SECRET is set (https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs).
 * This guards the endpoint from being triggered by anyone who finds the URL.
 */
export function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const esperado = Buffer.from(`Bearer ${secret}`);
  const recebido = Buffer.from(request.headers.get("authorization") ?? "");
  // Comparação em tempo constante: o tempo de resposta não revela quantos bytes bateram.
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}
