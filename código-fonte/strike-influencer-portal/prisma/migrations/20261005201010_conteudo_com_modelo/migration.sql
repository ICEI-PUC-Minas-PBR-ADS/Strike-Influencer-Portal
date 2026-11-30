-- AlterTable
ALTER TABLE "ContentPost" ADD COLUMN     "productId" TEXT;

-- CreateIndex
CREATE INDEX "ContentPost_productId_idx" ON "ContentPost"("productId");

-- AddForeignKey
ALTER TABLE "ContentPost" ADD CONSTRAINT "ContentPost_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
