-- E-mail do influenciador sempre na forma canônica (sem espaços nas bordas e
-- em minúsculas), a mesma de src/lib/auth/normalizarEmail.ts. Junto com o
-- índice único "Influencer_email_key" que já existe, isso garante unicidade
-- sem diferenciar maiúsculas de minúsculas.
--
-- NOT VALID: a regra vale para toda linha nova ou alterada a partir daqui, mas
-- NÃO confere as linhas antigas. Assim o deploy não falha se ainda houver
-- e-mails fora do padrão. Depois de rodar o backfill
-- (scripts/sql/normalizar-emails-2-aplicar.sql) e resolver as colisões
-- listadas por scripts/sql/normalizar-emails-1-relatorio.sql, validar com:
--   ALTER TABLE "Influencer" VALIDATE CONSTRAINT "Influencer_email_normalizado";
--
-- O Prisma não representa CHECK no schema e não remove esta restrição em
-- migrações futuras.
--
-- Reverter: ALTER TABLE "Influencer" DROP CONSTRAINT "Influencer_email_normalizado";
ALTER TABLE "Influencer"
  ADD CONSTRAINT "Influencer_email_normalizado"
  CHECK ("email" = lower(btrim("email"))) NOT VALID;
