import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { isDemoMode } from "@/lib/demo/demoMode";
import { listUnmappedActiveCoupons } from "@/lib/checkout/coupons";
import { getProspectForConversion } from "@/lib/prospects/queries";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { DemoCouponFields } from "@/components/admin/DemoCouponFields";
import { CupomPicker } from "@/components/admin/CupomPicker";
import { Button, Card, ErrorText, Input, Label } from "@/components/ui";

/** Códigos que a loja gera sozinha (ex.: strike1xgiw): ficam num grupo separado. */
const CUPOM_GERADO = /^strike[a-z0-9]{5}$/i;

/** "p" = porcentagem, "v" = valor em reais (como a Yampi devolve). */
function descreverDesconto(tipo: string, valor: string | number): string {
  const n = Number(valor);
  if (!Number.isFinite(n)) return `${tipo} ${valor}`;
  if (tipo === "p") return `${n.toLocaleString("pt-BR")}% de desconto`;
  if (tipo === "v") return `${n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} de desconto`;
  return `${tipo} ${valor}`;
}

export default async function NewInfluencerPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; prospectId?: string }>;
}) {
  const sessao = await verifyAdminSession("MANAGER");
  const { error, prospectId } = await searchParams;

  // Vindo da prospecção: nome e e-mail do candidato já preenchidos, e o
  // candidato fica ligado ao cadastro (ver vincularCandidato).
  const candidato = prospectId ? await getProspectForConversion(prospectId) : null;

  // No modo demonstração o cupom é digitado à mão; fora dele vem da Yampi.
  const demo = isDemoMode();
  const [promocodes, navCounts] = await Promise.all([
    demo ? Promise.resolve([]) : listUnmappedActiveCoupons(),
    getAdminNavCounts(),
  ]);
  // Novo visual: a lista separa os cupons com nome (os dos influenciadores) dos
  // gerados automaticamente pela loja, cada grupo em ordem alfabética.
  const ordenados = [...promocodes].sort((a, b) => a.code.localeCompare(b.code, "pt-BR"));
  const grupos = [
    { rotulo: "Com nome", cupons: ordenados.filter((p) => !CUPOM_GERADO.test(p.code)) },
    { rotulo: "Gerados automaticamente", cupons: ordenados.filter((p) => CUPOM_GERADO.test(p.code)) },
  ];

  return (
    <>
      <TopBar label="Admin">
        <AdminNav sessao={sessao} active="/admin" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/admin"
          className="mb-3 inline-block text-sm font-semibold underline decoration-strike-yellow decoration-2 underline-offset-4"
        >
          ← Influenciadores
        </Link>
        <h1 className="mb-2">Novo influenciador</h1>
        {candidato && (
          <p className="mb-4 text-sm text-strike-muted">
            A partir do candidato da prospecção <span className="font-semibold text-strike-black">@{candidato.handle}</span>.
          </p>
        )}

        <form
          method="POST"
          action="/api/admin/influencers"
          className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
        >
          {candidato && <input type="hidden" name="prospectId" value={candidato.id} />}

          <Card>
            <h2 className="mb-4 text-base">Dados</h2>
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" required className="mb-4" defaultValue={candidato?.name ?? ""} />

            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required defaultValue={candidato?.email ?? ""} />
            <p className="mt-2 text-xs text-strike-muted">É com este e-mail que a pessoa entra no painel dela.</p>
          </Card>

          <Card className="min-w-0">
            <h2 className="mb-4 text-base">Cupom da Yampi</h2>
            {demo ? (
              <DemoCouponFields />
            ) : (
              <>
                <CupomPicker
                  comNome={grupos[0].cupons.map((p) => ({
                    id: p.id,
                    code: p.code,
                    desconto: descreverDesconto(p.discountType, p.discountValue),
                  }))}
                  gerados={grupos[1].cupons.map((p) => ({
                    id: p.id,
                    code: p.code,
                    desconto: descreverDesconto(p.discountType, p.discountValue),
                  }))}
                />
                {promocodes.length === 0 && (
                  <p className="mb-4 text-sm text-strike-muted">
                    Nenhum cupom ativo sem influenciador encontrado na Yampi. Crie um lá primeiro.
                  </p>
                )}
              </>
            )}
          </Card>

          <div className="flex flex-col gap-3 lg:col-span-2 lg:items-end">
            {error && (
              <ErrorText>
                {error === "coupon_taken"
                  ? "Esse cupom já está vinculado a outro influenciador. Escolha outro."
                  : error === "email_taken"
                    ? "Já existe um influenciador com esse email."
                    : "Algo deu errado. Confira os campos e tente novamente."}
              </ErrorText>
            )}
            <Button type="submit" variant="secondary" className="w-full lg:w-auto">
              Criar influenciador
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
