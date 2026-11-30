-- CreateEnum
CREATE TYPE "ContentType" AS ENUM ('POST', 'STORY', 'REEL');

-- CreateEnum
CREATE TYPE "ContentNetwork" AS ENUM ('INSTAGRAM', 'TIKTOK', 'OTHER');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('PENDING_REVIEW', 'REVIEWED');

-- AlterTable
ALTER TABLE "Shipment" ADD COLUMN     "returnNote" TEXT;

-- CreateTable
CREATE TABLE "ContentPost" (
    "id" TEXT NOT NULL,
    "influencerId" TEXT NOT NULL,
    "shipmentId" TEXT,
    "type" "ContentType" NOT NULL,
    "network" "ContentNetwork" NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "url" TEXT,
    "note" TEXT,
    "status" "ContentStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ContentPost_influencerId_idx" ON "ContentPost"("influencerId");

-- CreateIndex
CREATE INDEX "ContentPost_shipmentId_idx" ON "ContentPost"("shipmentId");

-- CreateIndex
CREATE INDEX "ContentPost_status_idx" ON "ContentPost"("status");

-- AddForeignKey
ALTER TABLE "ContentPost" ADD CONSTRAINT "ContentPost_influencerId_fkey" FOREIGN KEY ("influencerId") REFERENCES "Influencer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentPost" ADD CONSTRAINT "ContentPost_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
