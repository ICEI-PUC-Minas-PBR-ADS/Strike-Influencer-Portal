import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createInfluencerSession } from "@/lib/auth/session";

const SetPasswordSchema = z.object({
  password: z.string().min(8),
  confirmPassword: z.string(),
});

export async function POST(request: NextRequest) {
  const session = await verifyInfluencerSession();

  const formData = await request.formData();
  const parsed = SetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return redirecionar("/dashboard/security?error=short");
  }

  if (parsed.data.password !== parsed.data.confirmPassword) {
    return redirecionar("/dashboard/security?error=mismatch");
  }

  const passwordHash = await hashPassword(parsed.data.password);
  // Sobe a versão da sessão: os cookies dos OUTROS aparelhos deixam de valer
  // na próxima requisição. Este aparelho recebe um cookie novo, já na versão
  // nova, para a pessoa continuar logada aqui.
  const atualizado = await prisma.influencer.update({
    where: { id: session.influencerId },
    data: { passwordHash, sessionVersion: { increment: 1 } },
    select: { id: true, sessionVersion: true },
  });
  await createInfluencerSession(atualizado);

  return redirecionar("/dashboard/security?success=1");
}
