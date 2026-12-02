import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getPendingInfluencers } from "@/lib/influencers/queries";
import { formatDateBR } from "@/lib/shared/format";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { Card } from "@/components/ui";
import { UsersTabs } from "@/components/admin/UsersTabs";
import { temNivel } from "@/lib/auth/adminRoles";

export default async function PendingInfluencersPage() {
  const sessao = await verifyAdminSession();
  const podeEditar = temNivel(sessao.role, "MANAGER");

  const [applications, navCounts] = await Promise.all([
    getPendingInfluencers(),
    getAdminNavCounts(),
  ]);

  return (
    <>
      <TopBar label="Admin">
        <AdminNav sessao={sessao} active="/admin/users" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-lg font-bold">Usuários</h1>
        <UsersTabs active="/admin/influencers/pending" sessao={sessao} pendentes={navCounts.pendingInfluencers} />

        {applications.length === 0 && (
          <Card>
            <p className="text-sm text-strike-muted">Nenhum cadastro pendente.</p>
          </Card>
        )}

        <div className="flex flex-col gap-4">
          {applications.map((app) => (
            <Card key={app.id}>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">{app.name}</h2>
                  <p className="text-sm text-strike-muted">{app.email}</p>
                </div>
                <span className="whitespace-nowrap text-xs text-strike-muted">
                  Enviado em {formatDateBR(app.createdAt)}
                </span>
              </div>

              <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-strike-muted">Telefone</dt>
                <dd>{app.phone}</dd>
                <dt className="text-strike-muted">CPF</dt>
                <dd>{app.cpf}</dd>
                <dt className="text-strike-muted">Camiseta</dt>
                <dd>{app.shirtSize}</dd>
                <dt className="text-strike-muted">Endereço</dt>
                <dd>
                  {app.addressStreet}, {app.addressNumber}
                  {app.addressComplement ? ` (${app.addressComplement})` : ""} — {app.addressNeighborhood},{" "}
                  {app.addressCity}/{app.addressState} — {app.addressZip}
                </dd>
                <dt className="text-strike-muted">Cupom desejado</dt>
                <dd className="font-semibold">{app.desiredCouponCode ?? "—"}</dd>
              </dl>

              {podeEditar && (
              <div className="flex gap-2">
                <Link
                  href={`/admin/influencers/${app.id}/approve`}
                  className="inline-flex min-h-11 items-center justify-center rounded-md bg-strike-yellow px-5 text-sm font-bold uppercase tracking-wide text-strike-night transition-colors hover:brightness-95"
                >
                  Aprovar
                </Link>
                <ConfirmButton
                  action={`/api/admin/influencers/${app.id}/reject`}
                  confirmText={`Recusar a inscrição de ${app.name}?`}
                  className="px-3 py-1.5 text-xs"
                >
                  Recusar
                </ConfirmButton>
              </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
