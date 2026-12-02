import Link from "next/link";
import { AdminNav } from "@/components/layout/AdminNav";
import { TopBar } from "@/components/layout/TopBar";
import { GoalProgressBar } from "@/components/shared/GoalProgressBar";
import { Button, ErrorText, Input, Label, Select, StatTile } from "@/components/ui";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { temNivel } from "@/lib/auth/adminRoles";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getCurrentMonthKeyBrazil, getRecentMonthOptionsBrazil } from "@/lib/dates/dateRanges";
import { formatMonthKeyPt, type GoalProgress } from "@/lib/goals/goals";
import { getGoalRowsForMonth } from "@/lib/goals/queries";
import { formatBRL, formatNumberBR } from "@/lib/shared/format";

const MESES_NO_FILTRO = 12;

const formatarConteudos = (n: number) => formatNumberBR(n);

/** "3 de 5" influenciadores que bateram a meta, entre os que têm meta naquela medida. */
function bateram(progressos: GoalProgress[]): { batida: number; comMeta: number } {
  const comMeta = progressos.filter((p) => p.target !== null);
  return { batida: comMeta.filter((p) => p.status === "BATIDA").length, comMeta: comMeta.length };
}

export default async function AdminGoalsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; error?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const podeEditar = temNivel(sessao.role, "MANAGER");
  const { month: monthParam, error } = await searchParams;

  const mesAtual = getCurrentMonthKeyBrazil();
  const opcoes = getRecentMonthOptionsBrazil(MESES_NO_FILTRO);
  const month = opcoes.some((o) => o.key === monthParam) ? monthParam! : mesAtual;
  const ehMesAtual = month === mesAtual;

  const [{ padrao, rows }, navCounts] = await Promise.all([getGoalRowsForMonth(month), getAdminNavCounts()]);

  const vendas = bateram(rows.map((r) => r.revenue));
  const conteudos = bateram(rows.map((r) => r.content));
  const totalVendas = rows.reduce((soma, r) => soma + r.revenue.actual, 0);
  const somaMetasVendas = rows.reduce((soma, r) => soma + (r.revenue.target ?? 0), 0);
  const nomeDoMes = formatMonthKeyPt(month);

  return (
    <>
      <TopBar label="Admin">
        {podeEditar && <Link href="/admin/influencers/new">+ Novo influenciador</Link>}
        <AdminNav sessao={sessao} active="/admin/goals" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Metas</h1>
            <p className="text-sm text-strike-muted">
              Meta mensal de vendas e de conteúdos conferidos. É acompanhamento: a comissão não muda.
            </p>
          </div>
          <form method="GET" className="flex items-center gap-2">
            <Select name="month" defaultValue={month} className="!w-auto" aria-label="Mês">
              {opcoes.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
              Filtrar
            </Button>
          </form>
        </div>

        <div className="mb-6 flex flex-wrap gap-4">
          <StatTile
            label="Meta de vendas batida"
            value={vendas.comMeta > 0 ? `${vendas.batida} de ${vendas.comMeta}` : "—"}
            hint="influenciadores com meta de vendas"
          />
          <StatTile
            label="Meta de conteúdo batida"
            value={conteudos.comMeta > 0 ? `${conteudos.batida} de ${conteudos.comMeta}` : "—"}
            hint="influenciadores com meta de conteúdo"
          />
          <StatTile
            label="Vendas do mês"
            value={formatBRL(totalVendas)}
            hint={somaMetasVendas > 0 ? `soma das metas: ${formatBRL(somaMetasVendas)}` : undefined}
          />
        </div>

        <section className="meta-destaque mb-6 rounded-xl bg-strike-black p-5 text-strike-white sm:p-6">
          <h2 className="mb-3 text-xl">Meta padrão</h2>
          {ehMesAtual && podeEditar ? (
            <form method="POST" action="/api/admin/goals/default" className="flex flex-wrap items-end gap-3">
              <div>
                <Label htmlFor="revenueTarget">Vendas no mês (R$)</Label>
                <Input
                  id="revenueTarget"
                  name="revenueTarget"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="sem meta"
                  defaultValue={padrao.revenue ?? ""}
                  className="!w-44"
                />
              </div>
              <div>
                <Label htmlFor="contentTarget">Conteúdos conferidos no mês</Label>
                <Input
                  id="contentTarget"
                  name="contentTarget"
                  type="number"
                  min={0}
                  step="1"
                  placeholder="sem meta"
                  defaultValue={padrao.content ?? ""}
                  className="!w-44"
                />
              </div>
              <Button type="submit" variant="secondary">Salvar meta padrão</Button>
              <p className="w-full text-xs text-strike-muted">
                Vale para todos os influenciadores sem ajuste próprio, a partir de {nomeDoMes}. Os meses anteriores
                continuam com a meta que tinham. Campo vazio = sem meta.
              </p>
              {error === "invalid" && <ErrorText>Use valores a partir de zero.</ErrorText>}
            </form>
          ) : (
            <p className="text-sm">
              Em {nomeDoMes}: vendas {padrao.revenue !== null ? formatBRL(padrao.revenue) : "sem meta"} ·{" "}
              {padrao.content !== null ? `${formatNumberBR(padrao.content)} conteúdos conferidos` : "conteúdos sem meta"}
              {!ehMesAtual && <span className="text-strike-muted"> (mês encerrado: metas só mudam no mês atual)</span>}
            </p>
          )}
        </section>

        <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                <th className="px-3 py-3">Influenciador</th>
                <th className="px-3 py-3">Vendas</th>
                <th className="px-3 py-3">Conteúdos conferidos</th>
                <th className="px-3 py-3">Meta</th>
                {podeEditar && ehMesAtual && <th className="px-3 py-3">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.influencerId} className="border-b border-strike-border last:border-0 align-top">
                  <td className="px-3 py-3">
                    <div className="font-medium">{row.name}</div>
                    <div className="text-xs text-strike-muted">{row.couponCode ?? "sem cupom"}</div>
                  </td>
                  <td className="px-3 py-3">
                    <GoalProgressBar progress={row.revenue} formatar={formatBRL} />
                  </td>
                  <td className="px-3 py-3">
                    <GoalProgressBar progress={row.content} formatar={formatarConteudos} />
                  </td>
                  <td className="px-3 py-3 text-xs">
                    {row.ajustada.revenue || row.ajustada.content ? (
                      <span className="font-semibold">Ajustada</span>
                    ) : (
                      <span className="text-strike-muted">Padrão</span>
                    )}
                  </td>
                  {podeEditar && ehMesAtual && (
                    <td className="px-3 py-3">
                      <Link
                        href={`/admin/goals/${row.influencerId}`}
                        className="whitespace-nowrap rounded-md border border-strike-border px-2 py-1 text-xs font-semibold hover:bg-white"
                      >
                        Ajustar
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-strike-muted">
                    Nenhum influenciador ativo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-strike-muted">
          Vendas: total dos pedidos válidos do cupom no mês, a mesma base das Análises. Conteúdos: só os conferidos pela
          equipe, pela data de publicação. &quot;No ritmo&quot; compara com a parte da meta proporcional aos dias já
          passados do mês.
        </p>
      </div>
    </>
  );
}
