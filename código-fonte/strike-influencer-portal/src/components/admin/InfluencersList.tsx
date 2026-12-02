import Link from "next/link";
import { Button } from "@/components/ui";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { formatBRL } from "@/lib/shared/format";
import { formatarTaxa, TAXA_PADRAO_PONTOS_BASE } from "@/lib/influencers/commission";
import type { getAdminInfluencerRows } from "@/lib/influencers/queries";
import { formatarPontos, nivelDaCarga } from "@/lib/merito/regras";

type DadosDaListagem = Awaited<ReturnType<typeof getAdminInfluencerRows>>;
type Linha = DadosDaListagem["rows"][number];

/**
 * Listagem de influenciadores do /admin (FE-07 + AR-07 etapa 5): tabela no
 * desktop, cards no mobile — mesmos dados e mesmas ações nas duas versões,
 * só CSS decide qual aparece (sem piscada de hidratação).
 */
export function InfluencersList({
  rows,
  totalMonthCommission,
  unpaidCount,
  estornosAposPagamentoCount,
  selectedMonth,
  selectedMonthLabel,
  q,
}: Omit<DadosDaListagem, "pagina"> & { selectedMonth: string; selectedMonthLabel: string; q?: string }) {
  const vazio = q ? `Nenhum influenciador encontrado para "${q}".` : "Nenhum influenciador ainda.";
  return (
    <>
      {/* Desktop: tabela */}
      <div className="hidden overflow-x-auto rounded-lg border border-strike-border bg-strike-white md:block">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
              <th className="px-3 py-3">Influenciador</th>
              <th className="px-3 py-3">Cupom</th>
              <th className="px-3 py-3">Pedidos</th>
              <th className="px-3 py-3">Vendas</th>
              <th className="px-3 py-3">Comissão</th>
              <th className="px-3 py-3" title="Pontos dos conteúdos conferidos no mês: reel 3, post 2, story 1">
                Carga
              </th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Pagamento</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((linha) => (
              <tr key={linha.influencer.id} className="border-b border-strike-border last:border-0">
                <td className="px-3 py-3">
                  <NomeComEmail linha={linha} />
                </td>
                <td className="px-3 py-3">{linha.influencer.coupon?.code ?? "—"}</td>
                <td className="px-3 py-3">{linha.monthOrderCount}</td>
                <td className="px-3 py-3">{formatBRL(linha.monthRevenue)}</td>
                <td className="px-3 py-3 font-semibold">
                  {formatBRL(linha.monthCommission)}
                  <TaxaPropria taxa={linha.commissionRate} />
                </td>
                <td className="px-3 py-3">
                  <Carga pontos={linha.monthContentPoints} />
                </td>
                <td className="px-3 py-3">
                  <StatusComAcao linha={linha} />
                </td>
                <td className="px-3 py-3">
                  <PagamentoComAcao linha={linha} selectedMonth={selectedMonth} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-strike-muted">
                  {vazio}
                </td>
              </tr>
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-strike-border bg-strike-black/[0.03] font-semibold">
                <td className="px-3 py-3" colSpan={4}>
                  Total a pagar em {selectedMonthLabel}
                  {unpaidCount > 0 && (
                    <span className="ml-2 font-normal text-strike-muted">
                      ({unpaidCount} pendente{unpaidCount > 1 ? "s" : ""})
                    </span>
                  )}
                  {estornosAposPagamentoCount > 0 && (
                    <span className="ml-2 font-normal text-strike-danger">
                      ({estornosAposPagamentoCount} com estorno após pagamento)
                    </span>
                  )}
                </td>
                <td className="px-3 py-3">{formatBRL(totalMonthCommission)}</td>
                <td className="px-3 py-3" colSpan={3}></td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Mobile: cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {rows.map((linha) => (
          <div
            key={linha.influencer.id}
            className="rounded-lg border border-strike-border bg-strike-white p-4"
          >
            <NomeComEmail linha={linha} />
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Cupom</dt>
                <dd>{linha.influencer.coupon?.code ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Pedidos</dt>
                <dd>{linha.monthOrderCount}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Vendas</dt>
                <dd>{formatBRL(linha.monthRevenue)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Comissão</dt>
                <dd className="font-semibold">
                  {formatBRL(linha.monthCommission)}
                  <TaxaPropria taxa={linha.commissionRate} />
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-strike-muted">Carga</dt>
                <dd>
                  <Carga pontos={linha.monthContentPoints} />
                </dd>
              </div>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-strike-border pt-3">
              <StatusComAcao linha={linha} />
              <PagamentoComAcao linha={linha} selectedMonth={selectedMonth} />
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <div className="rounded-lg border border-strike-border bg-strike-white p-6 text-center text-strike-muted">
            {vazio}
          </div>
        )}
        {rows.length > 0 && (
          <div className="rounded-lg border border-strike-border bg-strike-white p-4 text-sm font-semibold">
            Total a pagar em {selectedMonthLabel}: {formatBRL(totalMonthCommission)}
            {unpaidCount > 0 && (
              <span className="ml-2 font-normal text-strike-muted">
                ({unpaidCount} pendente{unpaidCount > 1 ? "s" : ""})
              </span>
            )}
            {estornosAposPagamentoCount > 0 && (
              <span className="ml-2 font-normal text-strike-danger">
                ({estornosAposPagamentoCount} com estorno após pagamento)
              </span>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/** Carga de conteúdo do mês: pontos e o nível, como o influenciador vê em Conquistas. */
function Carga({ pontos }: { pontos: number }) {
  if (pontos === 0) return <span className="text-strike-muted">—</span>;
  return (
    <span className="whitespace-nowrap">
      <span className="font-semibold">{formatarPontos(pontos)}</span>
      <span className="ml-1.5 text-xs text-strike-muted">{nivelDaCarga(pontos).atual.nome}</span>
    </span>
  );
}

function NomeComEmail({ linha }: { linha: Linha }) {
  return (
    <>
      <Link
        href={`/admin/influencers/${linha.influencer.id}/edit`}
        className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2 hover:text-strike-muted"
      >
        {linha.influencer.name}
      </Link>
      <div className="text-xs text-strike-muted">{linha.influencer.email}</div>
    </>
  );
}

function StatusComAcao({ linha }: { linha: Linha }) {
  const { influencer } = linha;
  return (
    <div className="flex items-center gap-2">
      <span
        className={
          influencer.status === "ACTIVE"
            ? "chip chip-ok"
            : "chip chip-neutro"
        }
      >
        {influencer.status === "ACTIVE" ? "Ativo" : "Inativo"}
      </span>
      {influencer.status === "ACTIVE" ? (
        <ConfirmButton
          action={`/api/admin/influencers/${influencer.id}/toggle-status`}
          confirmText={`Desativar ${influencer.name}?`}
          className="whitespace-nowrap px-2 py-1 text-xs"
        >
          Desativar
        </ConfirmButton>
      ) : (
        <form method="POST" action={`/api/admin/influencers/${influencer.id}/toggle-status`}>
          <Button type="submit" variant="ghost" className="whitespace-nowrap px-2 py-1 text-xs">
            Ativar
          </Button>
        </form>
      )}
    </div>
  );
}

/**
 * Pedido cancelado/estornado DEPOIS que a comissão do mês foi paga. O
 * histórico não é reescrito: a tela só avisa quanto da comissão paga se
 * referia a esses pedidos, para a equipe decidir (ex.: abater no mês seguinte).
 */
function EstornoAposPagamento({ linha }: { linha: Linha }) {
  const estorno = linha.estornoAposPagamento;
  if (!estorno) return null;
  const plural = estorno.pedidos > 1;
  return (
    <span
      className="chip chip-alerta"
      title={`${estorno.pedidos} pedido${plural ? "s" : ""} cancelado${plural ? "s" : ""} ou estornado${plural ? "s" : ""} depois do pagamento. Comissão paga sobre eles: ${formatBRL(estorno.comissaoCentavos / 100)}.`}
    >
      Estorno após pagamento: {formatBRL(estorno.comissaoCentavos / 100)}
    </span>
  );
}

/** Mostra a taxa ao lado da comissão só quando não é a padrão (5%). */
function TaxaPropria({ taxa }: { taxa: number }) {
  if (taxa === TAXA_PADRAO_PONTOS_BASE) return null;
  return <span className="ml-1 text-xs font-normal text-strike-muted">({formatarTaxa(taxa)})</span>;
}

function PagamentoComAcao({ linha, selectedMonth }: { linha: Linha; selectedMonth: string }) {
  const { influencer, monthCommission, isPaid } = linha;
  if (monthCommission <= 0 && !linha.estornoAposPagamento) {
    return <span className="text-strike-muted">—</span>;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <EstornoAposPagamento linha={linha} />
      <span
        className={
          isPaid
            ? "chip chip-ok"
            : "chip chip-pendente"
        }
      >
        {isPaid ? "Pago" : "Pendente"}
      </span>
      <ConfirmButton
        action={`/api/admin/influencers/${influencer.id}/commission-payment`}
        confirmText={
          isPaid
            ? `Desfazer o pagamento de ${influencer.name}?`
            : `Registrar a comissão de ${influencer.name} como paga?`
        }
        fields={{ month: selectedMonth }}
        className="whitespace-nowrap px-2 py-1 text-xs"
      >
        {isPaid ? "Desfazer" : "Marcar pago"}
      </ConfirmButton>
    </div>
  );
}
