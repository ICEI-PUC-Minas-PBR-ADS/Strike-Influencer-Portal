import "server-only";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Limite de tentativas guardado no banco, porque cada requisição na Vercel
 * pode cair numa instância diferente e memória local não serve.
 *
 * Um único comando SQL cria ou atualiza o balde da chave: se a janela venceu,
 * recomeça em 1; senão soma 1. Assim duas requisições simultâneas não se
 * atropelam.
 */
export interface LimiteDeTentativas {
  /** Quantas tentativas cabem na janela. */
  maximo: number;
  /** Duração da janela em milissegundos. */
  janelaMs: number;
}

export const LIMITE_LOGIN_ADMIN: LimiteDeTentativas = { maximo: 5, janelaMs: 15 * 60 * 1000 };
export const LIMITE_LOGIN_INFLUENCIADOR: LimiteDeTentativas = { maximo: 10, janelaMs: 15 * 60 * 1000 };
export const LIMITE_INSCRICAO: LimiteDeTentativas = { maximo: 5, janelaMs: 60 * 60 * 1000 };

/**
 * IP de quem chamou. Na Vercel o `x-forwarded-for` é preenchido pela própria
 * plataforma e o primeiro endereço é o do cliente.
 */
export function ipDoCliente(request: NextRequest): string {
  const encaminhado = request.headers.get("x-forwarded-for");
  const primeiro = encaminhado?.split(",")[0]?.trim();
  return primeiro || "desconhecido";
}

/**
 * Consome uma tentativa da chave e diz se ela ainda está dentro do limite.
 * Chave = escopo + identificador (IP, e-mail...), por exemplo "login-admin:1.2.3.4".
 */
export async function consumirTentativa(
  chave: string,
  limite: LimiteDeTentativas,
): Promise<{ permitido: boolean; tentativas: number }> {
  const agora = new Date();
  const fimDaJanela = new Date(agora.getTime() + limite.janelaMs);

  const linhas = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
    VALUES (${chave}, 1, ${fimDaJanela})
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimitBucket"."resetAt" <= ${agora} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= ${agora} THEN ${fimDaJanela} ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count"
  `;

  const tentativas = Number(linhas[0]?.count ?? 1);
  return { permitido: tentativas <= limite.maximo, tentativas };
}

/** Zera as chaves depois de um login bem-sucedido: só as falhas seguidas contam. */
export async function limparTentativas(chaves: string[]): Promise<void> {
  await prisma.rateLimitBucket.deleteMany({ where: { key: { in: chaves } } });
}

/** Consome uma tentativa em várias chaves (ex.: por IP e por e-mail) e nega se qualquer uma estourou. */
export async function consumirTentativas(
  chaves: string[],
  limite: LimiteDeTentativas,
): Promise<boolean> {
  const resultados = await Promise.all(chaves.map((chave) => consumirTentativa(chave, limite)));
  return resultados.every((r) => r.permitido);
}

/**
 * Apaga os baldes cuja janela já venceu. Um balde vencido não bloqueia
 * ninguém (a próxima tentativa recomeça a contagem), então apagá-lo não muda
 * nenhum limite: só impede a tabela de crescer para sempre, com uma linha por
 * IP e por e-mail que já tentou entrar. Roda 1x por dia pelo cron
 * /api/cron/limpar-tentativas.
 */
export async function limparTentativasVencidas(agora: Date = new Date()): Promise<number> {
  const { count } = await prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: agora } } });
  return count;
}
