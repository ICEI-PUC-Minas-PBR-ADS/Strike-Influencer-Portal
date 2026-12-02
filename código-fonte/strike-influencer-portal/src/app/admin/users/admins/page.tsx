import { verifyAdminSession } from "@/lib/auth/dal";
import { getAdminsAndAuditLog } from "@/lib/admin/queries";
import { NIVEIS, rotuloDoNivel } from "@/lib/auth/adminRoles";
import { rotuloDaAcao } from "@/lib/admin/auditLog";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { UsersTabs } from "@/components/admin/UsersTabs";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";

const MENSAGENS: Record<string, string> = {
  invalid: "Confira os campos: nome com 2 a 80 letras, e-mail válido e senha com pelo menos 8 caracteres.",
  email_taken: "Já existe um administrador com esse e-mail.",
  proprio: "Use a aba Meu perfil para mexer no seu próprio acesso.",
  criado: "Administrador criado.",
  atualizado: "Administrador atualizado.",
  senha: "Senha redefinida. As sessões abertas dessa pessoa foram encerradas.",
};

const ERROS = new Set(["invalid", "email_taken", "proprio"]);

function dataHoraBR(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** Aba "Administradores": só o dono chega aqui. Lista, cria, edita nível e redefine senha. */
export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const sessao = await verifyAdminSession("OWNER");
  const { msg } = await searchParams;

  const [{ admins, historico }, navCounts] = await Promise.all([
    getAdminsAndAuditLog(),
    getAdminNavCounts(),
  ]);

  return (
    <>
      <TopBar label="Admin">
        <AdminNav active="/admin/users" counts={navCounts} sessao={sessao} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-lg font-bold">Usuários</h1>
        <UsersTabs active="/admin/users/admins" sessao={sessao} pendentes={navCounts.pendingInfluencers} />

        {msg && MENSAGENS[msg] && (
          ERROS.has(msg) ? (
            <ErrorText>{MENSAGENS[msg]}</ErrorText>
          ) : (
            <p className="mb-3 rounded-md border border-strike-border bg-strike-white px-4 py-2 text-sm">
              {MENSAGENS[msg]}
            </p>
          )
        )}

        <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                  <th className="px-3 py-3">Nome</th>
                  <th className="px-3 py-3">E-mail</th>
                  <th className="px-3 py-3">Nível</th>
                  <th className="px-3 py-3">Situação</th>
                  <th className="px-3 py-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((adm) => {
                  const euMesmo = adm.id === sessao.adminId;
                  return (
                    <tr key={adm.id} className="border-b border-strike-border align-top last:border-b-0">
                      <td className="px-3 py-3 font-semibold">
                        {adm.name}
                        {euMesmo && <span className="ml-1 text-xs font-normal text-strike-muted">(você)</span>}
                      </td>
                      <td className="px-3 py-3 text-strike-muted">{adm.email}</td>
                      <td className="px-3 py-3">
                        {euMesmo ? (
                          rotuloDoNivel(adm.role)
                        ) : (
                          <form method="POST" action={`/api/admin/users/${adm.id}/update`} className="flex items-center gap-2">
                            <Select name="role" defaultValue={adm.role} className="!w-auto py-1 text-xs">
                              {NIVEIS.map((n) => (
                                <option key={n.valor} value={n.valor}>
                                  {n.rotulo}
                                </option>
                              ))}
                            </Select>
                            <Button type="submit" variant="ghost" className="px-2 py-1 text-xs">
                              Salvar
                            </Button>
                          </form>
                        )}
                      </td>
                      <td className="px-3 py-3">{adm.active ? "Ativo" : "Inativo"}</td>
                      <td className="px-3 py-3">
                        {euMesmo ? (
                          <span className="text-xs text-strike-muted">Meu perfil</span>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <form method="POST" action={`/api/admin/users/${adm.id}/update`}>
                              <input type="hidden" name="active" value={adm.active ? "0" : "1"} />
                              <Button type="submit" variant="ghost" className="px-2 py-1 text-xs">
                                {adm.active ? "Desativar" : "Ativar"}
                              </Button>
                            </form>
                            <form method="POST" action={`/api/admin/users/${adm.id}/password`} className="flex items-center gap-1">
                              <Input
                                name="password"
                                type="password"
                                placeholder="Nova senha"
                                minLength={8}
                                required
                                className="!w-32 py-1 text-xs"
                              />
                              <Button type="submit" variant="ghost" className="px-2 py-1 text-xs">
                                Redefinir
                              </Button>
                            </form>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Card>
            <h2 className="mb-3 font-bold">Novo administrador</h2>
            <form method="POST" action="/api/admin/users">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required minLength={2} maxLength={80} className="mb-3" />
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" required className="mb-3" />
              <Label htmlFor="role">Nível</Label>
              <Select id="role" name="role" defaultValue="MANAGER" className="mb-1">
                {NIVEIS.map((n) => (
                  <option key={n.valor} value={n.valor}>
                    {n.rotulo}
                  </option>
                ))}
              </Select>
              <ul className="mb-3 text-xs text-strike-muted">
                {NIVEIS.map((n) => (
                  <li key={n.valor}>
                    <span className="font-semibold">{n.rotulo}:</span> {n.descricao}
                  </li>
                ))}
              </ul>
              <Label htmlFor="password">Senha inicial</Label>
              <Input id="password" name="password" type="password" required minLength={8} className="mb-4" />
              <Button type="submit" className="w-full">
                Criar
              </Button>
            </form>
          </Card>
        </div>

        <h2 className="mb-2 mt-8 font-bold">Histórico de ações</h2>
        {historico.length === 0 ? (
          <Card>
            <p className="text-sm text-strike-muted">Nenhuma ação registrada ainda.</p>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                  <th className="px-3 py-2">Quando</th>
                  <th className="px-3 py-2">Quem</th>
                  <th className="px-3 py-2">Ação</th>
                  <th className="px-3 py-2">Alvo</th>
                  <th className="px-3 py-2">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {historico.map((h) => (
                  <tr key={h.id} className="border-b border-strike-border last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-2 text-strike-muted">{dataHoraBR(h.createdAt)}</td>
                    <td className="px-3 py-2">{h.adminName}</td>
                    <td className="px-3 py-2">{rotuloDaAcao(h.action)}</td>
                    <td className="px-3 py-2">{h.target ?? "—"}</td>
                    <td className="px-3 py-2 text-strike-muted">{h.details ?? "—"}</td>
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
