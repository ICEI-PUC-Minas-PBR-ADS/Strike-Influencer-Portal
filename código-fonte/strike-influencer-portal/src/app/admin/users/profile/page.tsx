import { verifyAdminSession } from "@/lib/auth/dal";
import { rotuloDoNivel } from "@/lib/auth/adminRoles";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { UsersTabs } from "@/components/admin/UsersTabs";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { Button, Card, ErrorText, Input, Label } from "@/components/ui";

const MENSAGENS: Record<string, string> = {
  invalid: "Confira os campos: nome com 2 a 80 letras e senha nova com pelo menos 8 caracteres.",
  email_taken: "Já existe um administrador com esse e-mail.",
  senha_atual: "A senha atual não confere.",
  perfil: "Perfil atualizado.",
  senha: "Senha trocada. Suas outras sessões foram encerradas.",
};
const ERROS = new Set(["invalid", "email_taken", "senha_atual"]);

/** Aba "Meu perfil": qualquer admin troca o próprio nome, e-mail e senha. */
export default async function AdminProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const { msg } = await searchParams;
  const navCounts = await getAdminNavCounts();

  return (
    <>
      <TopBar label="Admin">
        <AdminNav active="/admin/users" counts={navCounts} sessao={sessao} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="mb-4 text-lg font-bold">Usuários</h1>
        <UsersTabs active="/admin/users/profile" sessao={sessao} pendentes={navCounts.pendingInfluencers} />

        {msg && MENSAGENS[msg] && (
          ERROS.has(msg) ? (
            <ErrorText>{MENSAGENS[msg]}</ErrorText>
          ) : (
            <p className="mb-3 rounded-md border border-strike-border bg-strike-white px-4 py-2 text-sm">
              {MENSAGENS[msg]}
            </p>
          )
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <h2 className="mb-1 font-bold">Meus dados</h2>
            <p className="mb-3 text-xs text-strike-muted">{`Nível de acesso: ${rotuloDoNivel(sessao.role)}`}</p>
            <form method="POST" action="/api/admin/profile">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" defaultValue={sessao.name} required minLength={2} maxLength={80} className="mb-3" />
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" name="email" type="email" defaultValue={sessao.email} required className="mb-4" />
              <Button type="submit" className="w-full">
                Salvar
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold">Trocar senha</h2>
            <form method="POST" action="/api/admin/profile/password">
              <Label htmlFor="current">Senha atual</Label>
              <Input id="current" name="current" type="password" required className="mb-3" />
              <Label htmlFor="password">Nova senha</Label>
              <Input id="password" name="password" type="password" required minLength={8} className="mb-4" />
              <Button type="submit" className="w-full">
                Trocar senha
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
