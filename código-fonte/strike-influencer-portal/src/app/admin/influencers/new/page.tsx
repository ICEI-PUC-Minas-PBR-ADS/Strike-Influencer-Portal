import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { isDemoMode } from "@/lib/demo/demoMode";
import { listUnmappedActiveCoupons } from "@/lib/checkout/coupons";
import { TopBar } from "@/components/layout/TopBar";
import { DemoCouponFields } from "@/components/admin/DemoCouponFields";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";

export default async function NewInfluencerPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { error } = await searchParams;

  // No modo demonstração o cupom é digitado à mão; fora dele vem da Yampi.
  const demo = isDemoMode();
  const promocodes = demo ? [] : await listUnmappedActiveCoupons();

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin" className="text-white/70 hover:text-white">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-md flex-1 px-6 py-8">
        <h1 className="mb-4 text-lg font-bold">Novo influenciador</h1>
        <Card>
          <form method="POST" action="/api/admin/influencers">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" required className="mb-4" />

            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required className="mb-4" />

            {demo ? (
              <DemoCouponFields />
            ) : (
              <>
                <Label htmlFor="yampiPromoId">Cupom Yampi</Label>
                <Select id="yampiPromoId" name="yampiPromoId" required className="mb-1">
                  <option value="">Selecione um cupom…</option>
                  {promocodes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} ({p.discountType} {p.discountValue})
                    </option>
                  ))}
                </Select>
                {promocodes.length === 0 && (
                  <p className="mb-4 text-sm text-strike-muted">
                    Nenhum cupom ativo sem influenciador encontrado na Yampi. Crie um lá primeiro.
                  </p>
                )}
              </>
            )}

            {error && (
              <ErrorText>
                {error === "coupon_taken"
                  ? "Esse cupom já está vinculado a outro influenciador. Escolha outro."
                  : error === "email_taken"
                    ? "Já existe um influenciador com esse email."
                    : "Algo deu errado. Confira os campos e tente novamente."}
              </ErrorText>
            )}

            <Button type="submit" className="mt-3 w-full">
              Criar influenciador
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
