-- Comissão por influenciador, com vigência por mês (como as metas). Sem linha,
-- vale a taxa padrão de 5%; nenhum dado existente muda.
-- Para desfazer: DROP TABLE "InfluencerCommissionRate";

-- CreateTable
CREATE TABLE "InfluencerCommissionRate" (
    "influencerId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "rateBasisPoints" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InfluencerCommissionRate_pkey" PRIMARY KEY ("influencerId","month")
);

-- AddForeignKey
ALTER TABLE "InfluencerCommissionRate" ADD CONSTRAINT "InfluencerCommissionRate_influencerId_fkey" FOREIGN KEY ("influencerId") REFERENCES "Influencer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
