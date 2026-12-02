import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { mapErrorToResponse } from "@/lib/errors";
import { comAviso } from "@/lib/shared/aviso";
import { DemoCouponSchema, DemoInitialPasswordSchema, isDemoMode } from "@/lib/demo/demoMode";
import { CupomBestfySchema } from "@/lib/checkout/cupomBestfySchema";
import {
  aprovarInfluenciador,
  aprovarInfluenciadorComCupomBestfy,
  aprovarInfluenciadorDemo,
  type ResultadoAprovacao,
} from "@/lib/influencers/service";

const ApproveSchema = z.object({
  yampiPromoId: z.string().trim().min(1).max(40),
});

/** Modo demonstração: cupom digitado à mão e senha inicial em vez do link por e-mail. */
const ApproveDemoSchema = DemoCouponSchema.extend({
  initialPassword: DemoInitialPasswordSchema,
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const formData = await request.formData();
  const approveUrl = (codigo: string) => `/admin/influencers/${id}/approve?error=${codigo}`;

  const concluir = (resultado: ResultadoAprovacao) => {
    const aviso =
      resultado.resultado === "aprovado" && resultado.emailFalhou
        ? "influenciador-aprovado-sem-email"
        : "influenciador-aprovado";
    return redirecionar(comAviso("/admin/influencers/pending", aviso));
  };

  try {
    if (isDemoMode()) {
      const parsed = ApproveDemoSchema.safeParse(Object.fromEntries(formData));
      if (!parsed.success) {
        return redirecionar(approveUrl("invalid"));
      }
      const { initialPassword, ...cupom } = parsed.data;
      return concluir(
        await aprovarInfluenciadorDemo({ id, cupom, senhaInicial: initialPassword, sessao: acesso.sessao }),
      );
    }

    // Cupom da Bestfy: o formulário traz o código digitado em vez de um cupom da Yampi.
    if (formData.has("couponCode")) {
      const cupom = CupomBestfySchema.safeParse(Object.fromEntries(formData));
      if (!cupom.success) {
        return redirecionar(approveUrl("invalid"));
      }
      return concluir(await aprovarInfluenciadorComCupomBestfy({ id, cupom: cupom.data, sessao: acesso.sessao }));
    }

    const parsed = ApproveSchema.safeParse({ yampiPromoId: formData.get("yampiPromoId") });
    if (!parsed.success) {
      return redirecionar(approveUrl("invalid"));
    }
    return concluir(
      await aprovarInfluenciador({ id, yampiPromoId: parsed.data.yampiPromoId, sessao: acesso.sessao }),
    );
  } catch (erro) {
    return mapErrorToResponse(erro, request, approveUrl);
  }
}
