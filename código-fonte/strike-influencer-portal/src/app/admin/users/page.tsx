import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getInfluencersForUsersList } from "@/lib/influencers/queries";
import { formatDateBR } from "@/lib/shared/format";
import { temNivel } from "@/lib/auth/adminRoles";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { UsersTabs } from "@/components/admin/UsersTabs";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { Button, Card } from "@/components/ui";
import type { InfluencerStatus } from "@/generated/prisma/client";

const FILTROS: Array<{ valor: "todos" | InfluencerStatus; rotulo: string }> = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "ACTIVE", rotulo: "Ativos" },
  { valor: "INACTIVE", rotulo: "Inativos" },
  { valor: "PENDING", rotulo: "Pendentes" },
];

const ROTULO_STATUS: Record<InfluencerStatus, string> = {
  ACTIVE: "Ativo",
  INACTIVE: "Inativo",
  PENDING: "Pendente",
};

/** Cor do chip de cada situação (ver .chip em globals.css). */
const CHIP_STATUS: Record<InfluencerStatus, string> = {
  ACTIVE: "chip-ok",
  INACTIVE: "chip-neutro",
  PENDING: "chip-pendente",
};

/** Aba "Influenciadores" do menu Usuários: lista completa com filtro por status e ações. */
export default async function UsersInfluencersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const { status } = await searchParams;
  const filtro = FILTROS.find((f) => f.valor === status)?.valor ?? "todos";
  const podeEditar = temNivel(sessao.role, "MANAGER");

  const [influencers, navCounts] = await Promise.all([
    getInfluencersForUsersList(filtro),
    getAdminNavCounts(),
  ]);

  return (
    <>
      <TopBar label="Admin">
        {podeEditar && (
          <Link href="/admin/influencers/new" className="text-strike-yellow hover:brightness-110">
            + Novo influenciador
          </Link>
        )}
        <AdminNav active="/admin/users" counts={navCounts} sessao={sessao} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-lg font-bold">Usuários</h1>
        <UsersTabs active="/admin/users" sessao={sessao} pendentes={navCounts.pendingInfluencers} />

        <div className="mb-4 flex flex-wrap gap-2 text-xs">
          {FILTROS.map((f) => (
            <Link
              key={f.valor}
              href={f.valor === "todos" ? "/admin/users" : `/admin/users?status=${f.valor}`}
              className={
                f.valor === filtro
                  ? "rounded-full bg-strike-black px-3.5 py-1.5 font-bold uppercase tracking-[0.06em] text-strike-white"
                  : "rounded-full border-[1.5px] border-strike-border bg-strike-white px-3.5 py-1.5 font-bold uppercase tracking-[0.06em] text-strike-muted hover:border-strike-black hover:text-strike-black"
              }
            >
              {f.rotulo}
            </Link>
          ))}
        </div>

        {influencers.length === 0 ? (
          <Card>
            <p className="text-sm text-strike-muted">Nenhum influenciador neste filtro.</p>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                  <th className="px-3 py-3">Nome</th>
                  <th className="px-3 py-3">E-mail</th>
                  <th className="px-3 py-3">Cupom</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Desde</th>
                  <th className="px-3 py-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {influencers.map((inf) => (
                  <tr key={inf.id} className="border-b border-strike-border last:border-b-0">
                    <td className="px-3 py-3 font-semibold">{inf.name}</td>
                    <td className="px-3 py-3 text-strike-muted">{inf.email}</td>
                    <td className="px-3 py-3">{inf.coupon?.code ?? "—"}</td>
                    <td className="px-3 py-3">
                    <span className={`chip ${CHIP_STATUS[inf.status]}`}>{ROTULO_STATUS[inf.status]}</span>
                  </td>
                    <td className="px-3 py-3 text-strike-muted">{formatDateBR(inf.createdAt)}</td>
                    <td className="px-3 py-3">
                      {inf.status === "PENDING" ? (
                        podeEditar && (
                          <Link
                            href={`/admin/influencers/${inf.id}/approve`}
                            className="inline-flex min-h-9 items-center rounded-md bg-strike-yellow px-3 text-xs font-bold uppercase tracking-wide text-strike-night hover:brightness-95"
                          >
                            Aprovar
                          </Link>
                        )
                      ) : (
                        <div className="flex items-center gap-3">
                          {podeEditar && (
                            <Link
                              href={`/admin/influencers/${inf.id}/edit`}
                              className="text-xs font-bold uppercase underline decoration-strike-yellow decoration-2 underline-offset-4"
                            >
                              Editar
                            </Link>
                          )}
                          {podeEditar &&
                            (inf.status === "ACTIVE" ? (
                              <ConfirmButton
                                action={`/api/admin/influencers/${inf.id}/toggle-status`}
                                confirmText={`Desativar ${inf.name}?`}
                                fields={{ returnTo: `/admin/users${filtro === "todos" ? "" : `?status=${filtro}`}` }}
                                className="px-2 py-1 text-xs"
                              >
                                Desativar
                              </ConfirmButton>
                            ) : (
                              <form method="POST" action={`/api/admin/influencers/${inf.id}/toggle-status`}>
                                <input type="hidden" name="returnTo" value={`/admin/users${filtro === "todos" ? "" : `?status=${filtro}`}`} />
                                <Button type="submit" variant="ghost" className="px-2 py-1 text-xs">
                                  Ativar
                                </Button>
                              </form>
                            ))}
                          {!podeEditar && <span className="text-xs text-strike-muted">Somente leitura</span>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
