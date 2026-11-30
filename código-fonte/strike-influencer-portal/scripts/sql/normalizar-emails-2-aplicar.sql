-- PASSO 2 de 3 — ALTERA DADOS. Fazer BACKUP antes (no Neon: criar um branch
-- do banco, que é uma cópia instantânea). Idempotente: rodar de novo não muda
-- nada que já esteja normalizado.
--
-- Normaliza o e-mail SOMENTE dos influenciadores cujo e-mail normalizado não
-- colide com nenhum outro cadastro. Os grupos em colisão ficam intocados e
-- continuam aparecendo no passo 1 até a equipe resolver.
--
-- Como rodar: console SQL do Neon, ou
--   psql "$DATABASE_URL" -f scripts/sql/normalizar-emails-2-aplicar.sql
BEGIN;

UPDATE "Influencer" i
SET "email" = lower(btrim(i."email")),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE i."email" <> lower(btrim(i."email"))
  AND NOT EXISTS (
    SELECT 1 FROM "Influencer" o
    WHERE o."id" <> i."id" AND lower(btrim(o."email")) = lower(btrim(i."email"))
  );

-- Quantos ainda ficaram fora do padrão (devem ser só os das colisões).
SELECT count(*) AS ainda_fora_do_padrao
FROM "Influencer"
WHERE "email" <> lower(btrim("email"));

COMMIT;
