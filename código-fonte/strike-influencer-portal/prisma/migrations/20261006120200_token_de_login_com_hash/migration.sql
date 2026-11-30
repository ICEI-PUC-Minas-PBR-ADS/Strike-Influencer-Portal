-- O token do link de acesso deixa de ser guardado em texto puro: a coluna
-- "token" sai e entra "tokenHash" (SHA-256 em hexadecimal).
--
-- Os tokens existentes são APAGADOS, de propósito: estavam em texto puro e
-- valem no máximo 15 minutos. Quem tinha um link recém-enviado só precisa
-- pedir outro. Nenhum outro dado é afetado.
--
-- Reverter (os tokens apagados não voltam, e não precisam):
--   DROP INDEX "LoginToken_tokenHash_key";
--   ALTER TABLE "LoginToken" DROP COLUMN "tokenHash", ADD COLUMN "token" TEXT NOT NULL;
--   CREATE UNIQUE INDEX "LoginToken_token_key" ON "LoginToken"("token");

-- Invalida os tokens em texto puro
DELETE FROM "LoginToken";

-- DropIndex
DROP INDEX "LoginToken_token_key";

-- AlterTable
ALTER TABLE "LoginToken" DROP COLUMN "token",
ADD COLUMN     "tokenHash" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "LoginToken_tokenHash_key" ON "LoginToken"("tokenHash");
