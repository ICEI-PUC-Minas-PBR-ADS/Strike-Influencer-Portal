import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { PROSPECT_FORM_ERRORS, ProspectFormFields } from "@/components/admin/ProspectFormFields";
import { Button, Card, ErrorText } from "@/components/ui";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getProspectOwners } from "@/lib/prospects/queries";

export default async function NewProspectPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sessao = await verifyAdminSession("MANAGER");
  const { error } = await searchParams;
  const owners = await getProspectOwners();

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/prospects" className="topbar-secundaria">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <h1 className="mb-4 text-lg font-bold">Novo candidato</h1>
        <Card>
          <form method="POST" action="/api/admin/prospects">
            <ProspectFormFields owners={owners} defaults={{ ownerId: sessao.adminId }} />
            {error && <ErrorText>{PROSPECT_FORM_ERRORS[error] ?? PROSPECT_FORM_ERRORS.invalid}</ErrorText>}
            <Button type="submit" className="mt-4 w-full sm:w-auto">
              Cadastrar candidato
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
