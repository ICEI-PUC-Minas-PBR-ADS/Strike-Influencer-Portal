-- Modo de captura da Bestfy: guarda cada aviso do webhook e a venda completa
-- buscada na API, sem mexer em pedidos, comissões ou relatórios.
-- CreateTable
CREATE TABLE "BestfyEvento" (
    "id" TEXT NOT NULL,
    "recebidoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "evento" TEXT,
    "transactionId" TEXT,
    "status" TEXT,
    "payload" JSONB NOT NULL,
    "transacao" JSONB,
    "erro" TEXT,

    CONSTRAINT "BestfyEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BestfyEvento_transactionId_idx" ON "BestfyEvento"("transactionId");

-- CreateIndex
CREATE INDEX "BestfyEvento_recebidoEm_idx" ON "BestfyEvento"("recebidoEm");
