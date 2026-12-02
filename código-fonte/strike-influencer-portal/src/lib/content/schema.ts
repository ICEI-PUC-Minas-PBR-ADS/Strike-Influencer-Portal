import { z } from "zod";
import { CONTENT_NETWORKS, CONTENT_TYPES } from "@/lib/content/labels";
import { parseDateKeyBrazil } from "@/lib/dates/dateRanges";
import { emptyToUndefined } from "@/lib/shared/forms";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Formulário de registro de conteúdo preenchido pelo influenciador. */
export const ContentPostFormSchema = z.object({
  type: z.enum(CONTENT_TYPES),
  network: z.enum(CONTENT_NETWORKS),
  publishedAt: z
    .string()
    .regex(DATE_KEY)
    .refine((key) => !Number.isNaN(parseDateKeyBrazil(key).getTime()), "data inválida"),
  url: z.preprocess(emptyToUndefined, z.url({ protocol: /^https?$/ }).max(2048).optional()),
  shipmentId: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  /** Modelo (produto do catálogo) mostrado no conteúdo (FT-01b); a rota confere que existe. */
  productId: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(40).optional()),
  note: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
});

export type ContentPostForm = z.infer<typeof ContentPostFormSchema>;

/** Registro de conteúdo pela equipe em nome do influenciador (/admin/content/new). */
export const AdminContentPostFormSchema = ContentPostFormSchema.extend({
  influencerId: z.string().trim().min(1).max(40),
});
