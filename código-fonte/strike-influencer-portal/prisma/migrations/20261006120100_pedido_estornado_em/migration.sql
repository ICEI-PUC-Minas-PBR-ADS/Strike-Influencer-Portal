-- Marca de quando o pedido deixou de contar como venda (estorno, cancelamento
-- ou chargeback depois de pago). Coluna nova e opcional: nenhum dado existente
-- muda. Pedidos antigos ficam com NULL (não há como saber quando mudaram).
--
-- Reverter: ALTER TABLE "Order" DROP COLUMN "reversedAt";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "reversedAt" TIMESTAMP(3);
