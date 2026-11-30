import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getInfluencerById } from "@/lib/influencers/queries";
import { isDemoMode } from "@/lib/demo/demoMode";
import { listUnmappedActiveCoupons } from "@/lib/checkout/coupons";
import { TopBar } from "@/components/layout/TopBar";
import { DemoCouponFields } from "@/components/admin/DemoCouponFields";
import { Button, Card, ErrorText, Select } from "@/components/ui";
import { formatDateBR } from "@/lib/shared/format";

export default async function ApproveInfluencerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { id } = await params;
  const { error } = await searchParams;

  // No modo demonstração o cupom é digitado à mão; fora dele vem da Yampi.
  const demo = isDemoMode();
  const [influencer, promocodes] = await Promise.all([
    getInfluencerById(id),
    demo ? Promise.resolve([]) : listUnmappedActiveCoupons(),
  ]);
  if (!influencer || influencer.status !== "PENDING") notFound();

  const matchingPromocode = influencer.desiredCouponCode
    ? promocodes.find((p) => p.code.toLowerCase() === influencer.desiredCouponCode!.toLowerCase())
    : undefined;

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/influencers/pending" className="text-white/70 hover:text-white">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-md flex-1 px-6 py-8">
        <h1 className="mb-4 text-lg font-bold">Aprovar {influencer.name}</h1>

        <Card className="mb-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-strike-muted">Email</dt>
            <dd>{influencer.email}</dd>
            <dt className="text-strike-muted">Telefone</dt>
            <dd>{influencer.phone}</dd>
            <dt className="text-strike-muted">CPF</dt>
            <dd>{influencer.cpf}</dd>
            <dt className="text-strike-muted">Camiseta</dt>
            <dd>{influencer.shirtSize}</dd>
            <dt className="text-strike-muted">Endereço</dt>
            <dd>
              {influencer.addressStreet}, {influencer.addressNumber}
              {influencer.addressComplement ? ` (${influencer.addressComplement})` : ""} —{" "}
              {influencer.addressNeighborhood}, {influencer.addressCity}/{influencer.addressState} —{" "}
              {influencer.addressZip}
            </dd>
            <dt className="text-strike-muted">Cupom desejado</dt>
            <dd className="font-semibold">{influencer.desiredCouponCode ?? "—"}</dd>
            <dt className="text-strike-muted">Consentimento</dt>
            <dd>
              {influencer.privacyConsentAt
                ? `${formatDateBR(influencer.privacyConsentAt)} (política ${influencer.privacyPolicyVersion ?? "?"})`
                : "não registrado"}
            </dd>
          </dl>
        </Card>

        <Card>
          <form method="POST" action={`/api/admin/influencers/${influencer.id}/approve`}>
            {demo ? (
              <DemoCouponFields defaultCode={influencer.desiredCouponCode ?? undefined} />
            ) : (
              <>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-strike-muted">
              Cupom Yampi
            </label>
            <Select
              name="yampiPromoId"
              required
              defaultValue={matchingPromocode ? String(matchingPromocode.id) : ""}
              className="mb-1"
            >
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
            {promocodes.length > 0 && influencer.desiredCouponCode && !matchingPromocode && (
              <p className="mb-4 text-sm text-strike-muted">
                Nenhum cupom &ldquo;{influencer.desiredCouponCode}&rdquo; encontrado na Yampi ainda — crie um
                lá com esse código, ou escolha outro abaixo.
              </p>
            )}
              </>
            )}

            {error && (
              <ErrorText>
                {error === "coupon_taken"
                  ? "Esse cupom acabou de ser vinculado a outro influenciador. Escolha outro."
                  : "Algo deu errado. Confira os campos e tente novamente."}
              </ErrorText>
            )}

            <Button type="submit" className="mt-3 w-full">
              {demo ? "Aprovar" : "Aprovar e enviar acesso"}
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
