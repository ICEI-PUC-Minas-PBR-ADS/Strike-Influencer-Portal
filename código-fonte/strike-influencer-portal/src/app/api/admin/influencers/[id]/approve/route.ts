import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { mapErrorToResponse } from "@/lib/errors";
import { comAviso } from "@/lib/shared/aviso";
import { DemoCouponSchema, DemoInitialPasswordSchema, isDemoMode } from "@/lib/demo/demoMode";
import {
  aprovarInfluenciador,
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
    return NextResponse.redirect(
      new URL(comAviso("/admin/influencers/pending", aviso), request.url),
      303,
    );
  };

  try {
    if (isDemoMode()) {
      const parsed = ApproveDemoSchema.safeParse(Object.fromEntries(formData));
      if (!parsed.success) {
        return NextResponse.redirect(new URL(approveUrl("invalid"), request.url), 303);
      }
      const { initialPassword, ...cupom } = parsed.data;
      return concluir(
        await aprovarInfluenciadorDemo({ id, cupom, senhaInicial: initialPassword, sessao: acesso.sessao }),
      );
    }

    const parsed = ApproveSchema.safeParse({ yampiPromoId: formData.get("yampiPromoId") });
    if (!parsed.success) {
      return NextResponse.redirect(new URL(approveUrl("invalid"), request.url), 303);
    }
    return concluir(
      await aprovarInfluenciador({ id, yampiPromoId: parsed.data.yampiPromoId, sessao: acesso.sessao }),
    );
  } catch (erro) {
    return mapErrorToResponse(erro, request, approveUrl);
  }
}
