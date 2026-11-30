-- CreateIndex
CREATE INDEX "ContentPost_influencerId_productId_publishedAt_idx" ON "ContentPost"("influencerId", "productId", "publishedAt");
