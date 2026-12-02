-- Metas mensais (padrão e ajuste por influenciador, com vigência por mês) e
-- funil de prospecção de novos influenciadores. Só tabelas novas: nenhum dado
-- existente muda.
--
-- Reverter:
--   DROP TABLE "Prospect"; DROP TABLE "InfluencerGoal"; DROP TABLE "GoalDefault";
--   DROP TYPE "ProspectStage";

-- CreateEnum
CREATE TYPE "ProspectStage" AS ENUM ('IDENTIFIED', 'CONTACTED', 'NEGOTIATING', 'CLOSED', 'DISCARDED');

-- CreateTable
CREATE TABLE "GoalDefault" (
    "month" TEXT NOT NULL,
    "revenueTarget" DECIMAL(12,2),
    "contentTarget" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GoalDefault_pkey" PRIMARY KEY ("month")
);

-- CreateTable
CREATE TABLE "InfluencerGoal" (
    "influencerId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "revenueTarget" DECIMAL(12,2),
    "contentTarget" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InfluencerGoal_pkey" PRIMARY KEY ("influencerId","month")
);

-- CreateTable
CREATE TABLE "Prospect" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "network" "ContentNetwork" NOT NULL DEFAULT 'INSTAGRAM',
    "followers" INTEGER,
    "engagementRate" DECIMAL(5,2),
    "niche" TEXT,
    "city" TEXT,
    "state" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "source" TEXT,
    "fitScore" INTEGER,
    "stage" "ProspectStage" NOT NULL DEFAULT 'IDENTIFIED',
    "stageChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerId" TEXT,
    "nextContactAt" TIMESTAMP(3),
    "note" TEXT,
    "influencerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prospect_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_influencerId_key" ON "Prospect"("influencerId");

-- CreateIndex
CREATE INDEX "Prospect_stage_idx" ON "Prospect"("stage");

-- CreateIndex
CREATE INDEX "Prospect_nextContactAt_idx" ON "Prospect"("nextContactAt");

-- CreateIndex
CREATE INDEX "Prospect_ownerId_idx" ON "Prospect"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_network_handle_key" ON "Prospect"("network", "handle");

-- AddForeignKey
ALTER TABLE "InfluencerGoal" ADD CONSTRAINT "InfluencerGoal_influencerId_fkey" FOREIGN KEY ("influencerId") REFERENCES "Influencer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prospect" ADD CONSTRAINT "Prospect_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prospect" ADD CONSTRAINT "Prospect_influencerId_fkey" FOREIGN KEY ("influencerId") REFERENCES "Influencer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
