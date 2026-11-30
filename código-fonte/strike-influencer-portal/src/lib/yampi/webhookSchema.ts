import { z } from "zod";

/**
 * Valida o corpo do webhook da Yampi DEPOIS da assinatura HMAC (AR-01).
 * Forma confirmada contra pedidos reais (ver nota em upsertOrder.ts).
 * Campos não essenciais são opcionais e objetos usam passthrough: schema
 * rígido demais rejeitaria pedido legítimo. Payload que não passar é
 * registrado no log com o corpo, para reprocessar depois.
 */
export const YampiWebhookSchema = z
  .object({
    event: z.string().max(100),
    resource: z
      .object({
        id: z.number(),
        status: z.union([
          z.string(),
          z.object({ data: z.object({ alias: z.string().optional() }).loose().optional() }).loose(),
        ]),
        value_total: z.number(),
        value_discount: z.number().nullish(),
        value_products: z.number(),
        promocode_id: z.number().nullable(),
        created_at: z.object({ date: z.string(), timezone: z.string().optional() }).loose(),
      })
      .loose(),
  })
  .loose();

export type YampiWebhookPayload = z.infer<typeof YampiWebhookSchema>;
