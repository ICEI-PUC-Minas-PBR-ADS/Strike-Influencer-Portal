-- PASSO 1 de 3 — SOMENTE LEITURA. Pode rodar quantas vezes quiser.
--
-- Lista os e-mails de influenciador que estão fora do padrão (maiúsculas ou
-- espaços nas bordas) e, principalmente, as COLISÕES: cadastros diferentes que
-- virariam o mesmo e-mail depois da normalização. Colisões NÃO são mescladas
-- automaticamente: a equipe decide qual cadastro fica (ver ESTADO.md).
--
-- Como rodar: console SQL do Neon (cole e execute), ou
--   psql "$DATABASE_URL" -f scripts/sql/normalizar-emails-1-relatorio.sql

-- a) Colisões: cada linha é um grupo que precisa de decisão humana.
SELECT
  lower(btrim("email"))                                  AS email_normalizado,
  count(*)                                               AS cadastros,
  string_agg("email" || ' [' || "status" || ', id ' || "id" || ']', ' | ' ORDER BY "createdAt") AS originais
FROM "Influencer"
GROUP BY lower(btrim("email"))
HAVING count(*) > 1
ORDER BY 1;

-- b) Fora do padrão e SEM colisão: o passo 2 corrige estes sozinho.
SELECT i."id", i."email" AS email_atual, lower(btrim(i."email")) AS email_novo, i."status"
FROM "Influencer" i
WHERE i."email" <> lower(btrim(i."email"))
  AND NOT EXISTS (
    SELECT 1 FROM "Influencer" o
    WHERE o."id" <> i."id" AND lower(btrim(o."email")) = lower(btrim(i."email"))
  )
ORDER BY i."createdAt";
