import Link from "next/link";
import { notFound } from "next/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { PROSPECT_FORM_ERRORS, ProspectFormFields } from "@/components/admin/ProspectFormFields";
import { ProspectStageBadge } from "@/components/admin/ProspectStageBadge";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { Button, Card, ErrorText } from "@/components/ui";
import { verifyAdminSession } from "@/lib/auth/dal";
import { formatDateKeyBrazil } from "@/lib/dates/dateRanges";
import { diasDesde, type ProspectStageValue } from "@/lib/prospects/prospects";
import { getProspectForEdit } from "@/lib/prospects/queries";
import { formatDateBR } from "@/lib/shared/format";

export default async function EditProspectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { id } = await params;
  const { error } = await searchParams;

  const data = await getProspectForEdit(id);
  if (!data) notFound();
  const { prospect, owners } = data;
  const stage = prospect.stage as ProspectStageValue;
  const dias = diasDesde(prospect.stageChangedAt);

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/prospects" className="topbar-secundaria">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold">{prospect.name}</h1>
            <p className="text-sm text-strike-muted">
              Cadastrado em {formatDateBR(prospect.createdAt)} · nesta etapa há {dias} dia{dias === 1 ? "" : "s"}
            </p>
          </div>
          <ProspectStageBadge stage={stage} />
        </div>

        {stage === "CLOSED" && !prospect.influencer && (
          <Card className="mb-4 border-strike-yellow">
            <p className="text-sm">
              Candidato fechado. Cadastre como influenciador para ele receber cupom, entrar no painel e ter as vendas
              acompanhadas. Nome e e-mail já vão preenchidos.
            </p>
            <Link
              href={`/admin/influencers/new?prospectId=${prospect.id}`}
              className="mt-3 inline-block rounded-md bg-strike-black px-4 py-2 text-sm font-semibold text-strike-white"
            >
              Cadastrar como influenciador
            </Link>
          </Card>
        )}
        {prospect.influencer && (
          <Card className="mb-4">
            <p className="text-sm">
              Virou influenciador:{" "}
              <Link href={`/admin/influencers/${prospect.influencer.id}/edit`} className="font-semibold underline">
                {prospect.influencer.name}
              </Link>
            </p>
          </Card>
        )}

        <Card>
          <form method="POST" action={`/api/admin/prospects/${prospect.id}/update`}>
            <ProspectFormFields
              owners={owners}
              defaults={{
                name: prospect.name,
                handle: prospect.handle,
                network: prospect.network,
                followers: prospect.followers,
                engagementRate: prospect.engagementRate === null ? null : Number(prospect.engagementRate),
                niche: prospect.niche,
                city: prospect.city,
                state: prospect.state,
                email: prospect.email,
                phone: prospect.phone,
                source: prospect.source,
                fitScore: prospect.fitScore,
                stage: prospect.stage,
                ownerId: prospect.ownerId,
                nextContactAt: prospect.nextContactAt ? formatDateKeyBrazil(prospect.nextContactAt) : null,
                note: prospect.note,
              }}
            />
            {error && <ErrorText>{PROSPECT_FORM_ERRORS[error] ?? PROSPECT_FORM_ERRORS.invalid}</ErrorText>}
            <Button type="submit" className="mt-4 w-full sm:w-auto">
              Salvar
            </Button>
          </form>
        </Card>

        <div className="mt-6">
          <ConfirmButton
            action={`/api/admin/prospects/${prospect.id}/delete`}
            confirmText="Excluir este candidato? Os dados dele saem do sistema."
            className="px-3 py-1 text-xs"
          >
            Excluir candidato
          </ConfirmButton>
        </div>
      </div>
    </>
  );
}
