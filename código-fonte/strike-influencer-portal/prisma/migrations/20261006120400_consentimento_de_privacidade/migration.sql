-- LGPD: data e versão da política de privacidade aceita na inscrição pública.
-- Colunas novas e opcionais: cadastros existentes ficam com NULL ("não
-- registrado"), nenhum dado muda.
--
-- Reverter:
--   ALTER TABLE "Influencer" DROP COLUMN "privacyConsentAt", DROP COLUMN "privacyPolicyVersion";

-- AlterTable
ALTER TABLE "Influencer" ADD COLUMN     "privacyConsentAt" TIMESTAMP(3),
ADD COLUMN     "privacyPolicyVersion" TEXT;
