import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { prisma } from "@/lib/prisma";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { isValidMonthKey } from "@/lib/dates/dateRanges";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;

  const formData = await request.formData();
  const month = String(formData.get("month") ?? "");

  let aviso = "";
  if (isValidMonthKey(month)) {
    const existing = await prisma.commissionPayment.findUnique({
      where: { influencerId_month: { influencerId: id, month } },
    });
    const nextPaid = !(existing?.paid ?? false);
    aviso = nextPaid ? "pagamento-registrado" : "pagamento-desfeito";

    await prisma.commissionPayment.upsert({
      where: { influencerId_month: { influencerId: id, month } },
      create: { influencerId: id, month, paid: nextPaid, paidAt: nextPaid ? new Date() : null },
      update: { paid: nextPaid, paidAt: nextPaid ? new Date() : null },
    });
  }

  return redirecionar(`/admin?month=${month}${aviso ? `&ok=${aviso}` : ""}`);
}
