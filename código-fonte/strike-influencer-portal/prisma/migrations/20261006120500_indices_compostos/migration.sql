-- Índices compostos para as consultas por período: vendas de um cupom entre
-- duas datas e cliques de um link entre duas datas. Só acrescenta índices;
-- os índices simples existentes ficam (removê-los é decisão para depois de
-- medir). Em tabelas pequenas a criação é instantânea; o CREATE INDEX trava
-- escritas na tabela enquanto roda.
--
-- Reverter:
--   DROP INDEX "Order_couponId_orderedAt_idx";
--   DROP INDEX "ClickEvent_utmLinkId_clickedAt_idx";

-- CreateIndex
CREATE INDEX "Order_couponId_orderedAt_idx" ON "Order"("couponId", "orderedAt");

-- CreateIndex
CREATE INDEX "ClickEvent_utmLinkId_clickedAt_idx" ON "ClickEvent"("utmLinkId", "clickedAt");
