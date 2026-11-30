-- Versão de sessão do influenciador, igual à do admin: trocar a senha sobe a
-- versão e derruba as sessões antigas. Coluna nova com padrão 1: nenhum dado
-- existente muda e cookies emitidos antes valem como versão 1.
--
-- Reverter: ALTER TABLE "Influencer" DROP COLUMN "sessionVersion";

-- AlterTable
ALTER TABLE "Influencer" ADD COLUMN     "sessionVersion" INTEGER NOT NULL DEFAULT 1;
