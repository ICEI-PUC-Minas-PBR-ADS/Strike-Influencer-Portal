import { z } from "zod";
import { CONTENT_NETWORKS } from "@/lib/content/labels";
import { parseDateParamBrazil } from "@/lib/dates/dateRanges";
import { emailSchema } from "@/lib/auth/emailSchema";
import { emptyToUndefined } from "@/lib/shared/forms";
import { BRAZIL_STATES } from "@/lib/shared/brazilStates";
import { HANDLE_PATTERN, normalizeHandle, PROSPECT_STAGES } from "@/lib/prospects/prospects";

const UFS = BRAZIL_STATES.map(([uf]) => uf) as [string, ...string[]];

/** Tira separador de milhar digitado à mão ("12.500" → "12500"); deixa o resto para a validação. */
function inteiroDigitado(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  const limpo = valor.trim();
  if (limpo === "") return undefined;
  return /^\d{1,3}(\.\d{3})+$/.test(limpo) ? limpo.replace(/\./g, "") : limpo;
}

/** Aceita vírgula decimal ("3,5" → "3.5"). */
function decimalDigitado(valor: unknown): unknown {
  if (typeof valor !== "string") return valor;
  const limpo = valor.trim();
  return limpo === "" ? undefined : limpo.replace(",", ".");
}

const textoOpcional = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

/** Formulário de candidato da prospecção (novo e edição). */
export const ProspectFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  handle: z.preprocess(
    (v) => (typeof v === "string" ? normalizeHandle(v) : v),
    z.string().regex(HANDLE_PATTERN),
  ),
  network: z.enum(CONTENT_NETWORKS),
  followers: z.preprocess(inteiroDigitado, z.coerce.number().int().min(0).max(1_000_000_000).optional()),
  engagementRate: z.preprocess(decimalDigitado, z.coerce.number().min(0).max(100).optional()),
  niche: textoOpcional(60),
  city: textoOpcional(80),
  state: z.preprocess(emptyToUndefined, z.enum(UFS).optional()),
  email: z.preprocess(emptyToUndefined, emailSchema(200).optional()),
  phone: textoOpcional(30),
  source: textoOpcional(80),
  fitScore: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(5).optional()),
  stage: z.enum(PROSPECT_STAGES),
  ownerId: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(40).optional()),
  nextContactAt: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine((v) => parseDateParamBrazil(v) !== null, "data inválida")
      .optional(),
  ),
  note: textoOpcional(2000),
});

export type ProspectForm = z.infer<typeof ProspectFormSchema>;

/** Dados prontos para o Prisma a partir do formulário validado. */
export function prospectData(form: ProspectForm) {
  return {
    name: form.name,
    handle: form.handle,
    network: form.network,
    followers: form.followers ?? null,
    engagementRate: form.engagementRate ?? null,
    niche: form.niche ?? null,
    city: form.city ?? null,
    state: form.state ?? null,
    email: form.email ?? null,
    phone: form.phone ?? null,
    source: form.source ?? null,
    fitScore: form.fitScore ?? null,
    stage: form.stage,
    ownerId: form.ownerId ?? null,
    nextContactAt: form.nextContactAt ? parseDateParamBrazil(form.nextContactAt) : null,
    note: form.note ?? null,
  };
}
