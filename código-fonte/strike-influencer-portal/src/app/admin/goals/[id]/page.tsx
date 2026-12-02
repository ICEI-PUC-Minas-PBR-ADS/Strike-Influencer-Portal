import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { Button, Card, ErrorText, Input, Label } from "@/components/ui";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getCurrentMonthKeyBrazil } from "@/lib/dates/dateRanges";
import { formatMonthKeyPt } from "@/lib/goals/goals";
import { getGoalAdjustData } from "@/lib/goals/queries";
import { formatBRL } from "@/lib/shared/format";

/** Gestor ou dono ajusta a meta de um influenciador a partir do mês atual. */
export default async function AdjustGoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { id } = await params;
  const { error } = await searchParams;
  const month = getCurrentMonthKeyBrazil();

  const data = await getGoalAdjustData(id, month);
  if (!data) notFound();
  const { influencer, padrao, ajuste } = data;

  const textoPadraoVendas = padrao.revenue !== null ? formatBRL(padrao.revenue) : "sem meta";
  const textoPadraoConteudos = padrao.content !== null ? String(padrao.content) : "sem meta";

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/goals" className="text-white/70 hover:text-white">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-md flex-1 px-6 py-8">
        <h1 className="mb-1 text-lg font-bold">{`Meta de ${influencer.name}`}</h1>
        <p className="mb-4 text-sm text-strike-muted">
          Vale a partir de {formatMonthKeyPt(month)}. Deixe vazio para seguir a meta padrão; use 0 para não ter meta
          naquela medida.
        </p>
        <Card>
          <form method="POST" action={`/api/admin/goals/${influencer.id}`}>
            <Label htmlFor="revenueTarget">Vendas no mês (R$)</Label>
            <Input
              id="revenueTarget"
              name="revenueTarget"
              type="number"
              min={0}
              step="0.01"
              placeholder={`padrão: ${textoPadraoVendas}`}
              defaultValue={ajuste.revenue ?? ""}
              className="mb-4"
            />
            <Label htmlFor="contentTarget">Conteúdos conferidos no mês</Label>
            <Input
              id="contentTarget"
              name="contentTarget"
              type="number"
              min={0}
              step="1"
              placeholder={`padrão: ${textoPadraoConteudos}`}
              defaultValue={ajuste.content ?? ""}
              className="mb-4"
            />
            {error === "invalid" && <ErrorText>Use valores a partir de zero.</ErrorText>}
            <Button type="submit" className="w-full">
              Salvar meta
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
