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

  // No modo demonstração o cupom é digitado à mão. Fora dele, o padrão é o
  // cupom criado na Bestfy (digitado), e a Yampi fica como alternativa. Se a
  // Yampi não responder, a tela continua funcionando só com a Bestfy.
  const demo = isDemoMode();
  const [influencer, promocodes] = await Promise.all([
    getInfluencerById(id),
    demo
      ? Promise.resolve([])
      : listUnmappedActiveCoupons().catch((erro) => {
          console.error("Yampi indisponível na aprovação (segue só com o cupom da Bestfy):", erro);
          return null;
        }),
  ]);
  if (!influencer || influencer.status !== "PENDING") notFound();

  const matchingPromocode =
    promocodes && influencer.desiredCouponCode
      ? promocodes.find((p) => p.code.toLowerCase() === influencer.desiredCouponCode!.toLowerCase())
      : undefined;

  const mensagemDeErro =
    error === "coupon_taken"
      ? "Esse cupom já está vinculado a outro influenciador. Confira o código ou escolha outro."
      : error
        ? "Algo deu errado. Confira os campos e tente novamente."
        : null;

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/influencers/pending" className="topbar-secundaria">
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

        {demo ? (
          <Card>
            <form method="POST" action={`/api/admin/influencers/${influencer.id}/approve`}>
              <DemoCouponFields defaultCode={influencer.desiredCouponCode ?? undefined} />
              {mensagemDeErro && <ErrorText>{mensagemDeErro}</ErrorText>}
              <Button type="submit" className="mt-3 w-full">
                Aprovar
              </Button>
            </form>
          </Card>
        ) : (
          <>
            <Card>
              <h2 className="mb-1 text-base">Cupom da Bestfy</h2>
              <p className="mb-4 text-sm text-strike-muted">
                Crie o cupom na Bestfy primeiro e digite aqui o mesmo código. É por ele que as vendas
                chegam ao painel do influenciador. Vendas que já tenham chegado com esse código são
                ligadas a ele na aprovação.
              </p>
              <form method="POST" action={`/api/admin/influencers/${influencer.id}/approve`}>
                <DemoCouponFields
                  defaultCode={influencer.desiredCouponCode ?? undefined}
                  comSenha={false}
                  rotuloDoCodigo="Código do cupom na Bestfy"
                />
                {mensagemDeErro && <ErrorText>{mensagemDeErro}</ErrorText>}
                <Button type="submit" className="mt-3 w-full">
                  Aprovar e enviar acesso
                </Button>
              </form>
            </Card>

            <Card className="mt-4">
              <h2 className="mb-1 text-base">Ou use um cupom da Yampi</h2>
              {promocodes === null ? (
                <p className="text-sm text-strike-muted">
                  Não foi possível consultar a Yampi agora. Use o cupom da Bestfy acima ou tente de novo
                  mais tarde.
                </p>
              ) : promocodes.length === 0 ? (
                <p className="text-sm text-strike-muted">Nenhum cupom ativo sem influenciador na Yampi.</p>
              ) : (
                <form method="POST" action={`/api/admin/influencers/${influencer.id}/approve`}>
                  <Select
                    name="yampiPromoId"
                    required
                    aria-label="Cupom da Yampi"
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
                  <Button type="submit" variant="ghost" className="mt-3 w-full">
                    Aprovar com cupom da Yampi
                  </Button>
                </form>
              )}
            </Card>
          </>
        )}
      </div>
    </>
  );
}
