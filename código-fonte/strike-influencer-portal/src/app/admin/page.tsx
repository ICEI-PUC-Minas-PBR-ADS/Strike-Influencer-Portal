import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getAdminInfluencerRows } from "@/lib/influencers/queries";
import { InfluencersList } from "@/components/admin/InfluencersList";
import {
  getCurrentMonthKeyBrazil,
  getRecentMonthOptionsBrazil,
  isValidMonthKey,
} from "@/lib/dates/dateRanges";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { Button, Select } from "@/components/ui";
import { Pagination } from "@/components/shared/Pagination";
import { SearchInput } from "@/components/shared/SearchInput";
import { resolveSearch } from "@/lib/shared/pagination";
import { isDemoMode, semeaduraDemoPermitida } from "@/lib/demo/demoMode";
import { temNivel } from "@/lib/auth/adminRoles";

const MONTH_OPTIONS_COUNT = 12;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; q?: string; page?: string; demo?: string; pedidos?: string; erro?: string }>;
}) {
  const sessao = await verifyAdminSession();

  const { month: requestedMonth, q: qParam, page, demo: demoAviso, pedidos: demoPedidos, erro } = await searchParams;
  const podeEditar = temNivel(sessao.role, "MANAGER");
  const demo = isDemoMode();
  const podeSemear = semeaduraDemoPermitida();
  const selectedMonth =
    requestedMonth && isValidMonthKey(requestedMonth) ? requestedMonth : getCurrentMonthKeyBrazil();
  const monthOptions = getRecentMonthOptionsBrazil(MONTH_OPTIONS_COUNT);
  const q = resolveSearch(qParam);

  const [{ rows, totalMonthCommission, unpaidCount, estornosAposPagamentoCount, pagina }, navCounts] =
    await Promise.all([
      getAdminInfluencerRows(selectedMonth, { q, page }),
      getAdminNavCounts(),
    ]);

  const selectedMonthLabel =
    monthOptions.find((o) => o.key === selectedMonth)?.label ?? selectedMonth;

  return (
    <>
      <TopBar label="Admin">
        {podeSemear && podeEditar && (
          <form method="POST" action="/api/admin/demo-seed">
            <button
              type="submit"
              className="text-white/70 hover:text-white"
              title="Apaga tudo e carrega influenciadores, pedidos, envios e conteúdos fictícios"
            >
              Carregar dados de demonstração
            </button>
          </form>
        )}
        {!demo && podeEditar && (
          <form method="POST" action="/api/admin/sync-orders">
            <button
              type="submit"
              className="text-white/70 hover:text-white"
              title="Puxa pedidos anteriores ao mapeamento do cupom, ou perdidos pelo webhook"
            >
              Resincronizar pedidos
            </button>
          </form>
        )}
        {podeEditar && (
          <Link href="/admin/influencers/new" className="text-strike-yellow hover:brightness-110">
            + Novo influenciador
          </Link>
        )}
        <AdminNav sessao={sessao} active="/admin" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {erro === "sem-permissao" && (
          <p className="mb-4 rounded-md border border-strike-danger bg-strike-white px-4 py-2 text-sm text-strike-danger">
            Seu nível de acesso não permite essa ação. Fale com um dono do painel.
          </p>
        )}
        {demoAviso === "semeado" && (
          <p className="mb-4 rounded-md border border-strike-border bg-strike-white px-4 py-2 text-sm">
            Dados de demonstração carregados{demoPedidos ? ` (${demoPedidos} pedidos)` : ""}. Todos
            os influenciadores entram com a senha <span className="font-semibold">demo12345</span>, e
            os administradores de exemplo (admin, gestor e leitura @demo.strike) também.
          </p>
        )}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-bold">Influenciadores</h1>

          <form method="GET" role="search" className="flex flex-wrap items-center gap-2">
            <SearchInput defaultValue={q} placeholder="Nome, e-mail ou cupom" ariaLabel="Buscar influenciador" />
            <Select name="month" defaultValue={selectedMonth} className="!w-auto">
              {monthOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
              Filtrar
            </Button>
          </form>
        </div>

        <InfluencersList
          rows={rows}
          totalMonthCommission={totalMonthCommission}
          unpaidCount={unpaidCount}
          estornosAposPagamentoCount={estornosAposPagamentoCount}
          selectedMonth={selectedMonth}
          selectedMonthLabel={selectedMonthLabel}
          q={q}
        />
        <Pagination pagina={pagina} basePath="/admin" params={{ month: selectedMonth, q }} />
      </div>
    </>
  );
}
