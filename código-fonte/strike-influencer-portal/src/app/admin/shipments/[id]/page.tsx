import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/layout/AdminNav";
import { ContentReviewActions } from "@/components/admin/ContentReviewActions";
import { ContentStatusBadge, ContentTypeBadge } from "@/components/shared/ContentBadges";
import { TopBar } from "@/components/layout/TopBar";
import { Button, Card, ErrorText, Input, Label, StatTile, Textarea } from "@/components/ui";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { CONTENT_NETWORK_LABELS, summarizeContentCounts } from "@/lib/content/labels";
import { verifyAdminSession } from "@/lib/auth/dal";
import { temNivel } from "@/lib/auth/adminRoles";
import { formatBRL, formatDateBR, formatNumberBR, formatPercentBR } from "@/lib/shared/format";
import { computeShipmentInvestment } from "@/lib/shipments/investment";
import { getShipmentDetail } from "@/lib/shipments/queries";
import { getShipmentReturn, resolveReturnWindowDays } from "@/lib/shipments/returns";

export default async function ShipmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ windowDays?: string; saved?: string; error?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const podeEditar = temNivel(sessao.role, "MANAGER");
  const { id } = await params;
  const { windowDays: windowDaysParam, saved, error } = await searchParams;
  const windowDays = resolveReturnWindowDays(windowDaysParam);

  const [shipment, navCounts] = await Promise.all([
    getShipmentDetail(id),
    getAdminNavCounts(),
  ]);
  if (!shipment) notFound();

  const shipmentReturn = await getShipmentReturn(shipment, windowDays);
  const investment = computeShipmentInvestment(shipment);
  const hasCoupon = shipmentReturn.hasCoupon;
  const detailUrl = `/admin/shipments/${shipment.id}?windowDays=${windowDays}`;
  const windowLabel = `${formatDateBR(shipmentReturn.window.start)} a ${formatDateBR(shipmentReturn.window.end)}`;

  return (
    <>
      <TopBar label="Admin">
        <Link href={`/admin/shipments/${shipment.id}/edit`} className="text-strike-yellow hover:brightness-110">
          Editar envio
        </Link>
        <AdminNav sessao={sessao} active="/admin/shipments" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link href="/admin/shipments" className="text-xs text-strike-muted hover:text-strike-black">
              ← Todos os envios
            </Link>
            <h1 className="mt-1 text-lg font-bold">Envio de {formatDateBR(shipment.shippedAt)}</h1>
            <p className="text-sm text-strike-muted">
              Para{" "}
              <Link
                href={`/admin/influencers/${shipment.influencer.id}/edit`}
                className="font-medium text-strike-black underline decoration-strike-yellow decoration-2 underline-offset-2"
              >
                {shipment.influencer.name}
              </Link>
              {shipment.collection ? ` · Coleção ${shipment.collection.name}` : ""}
              {hasCoupon ? ` · Cupom ${shipment.influencer.coupon?.code}` : " · Sem cupom vinculado"}
            </p>
            {shipment.note && <p className="mt-1 text-sm text-strike-muted">Observação do envio: {shipment.note}</p>}
          </div>

          <form method="GET" className="flex items-end gap-2">
            <div>
              <Label htmlFor="windowDays">Janela de retorno (dias)</Label>
              <Input id="windowDays" name="windowDays" type="number" min={1} max={365} defaultValue={windowDays} className="!w-28" />
            </div>
            <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
              Aplicar
            </Button>
          </form>
        </div>

        <div className="mb-8 flex flex-wrap gap-4">
          <StatTile
            label="Investimento"
            value={formatBRL(investment.total)}
            hint={`${formatBRL(investment.itemsCost)} em produtos + ${formatBRL(investment.shippingFee)} de frete`}
          />
          <StatTile
            label={`Vendas em ${windowDays} dias`}
            value={hasCoupon ? formatBRL(shipmentReturn.revenue) : "—"}
            hint={
              hasCoupon
                ? `${shipmentReturn.orderCount} pedido${shipmentReturn.orderCount === 1 ? "" : "s"} de ${windowLabel}`
                : "O influenciador não tem cupom; nada a medir"
            }
          />
          <StatTile
            label="ROI"
            value={shipmentReturn.roi && hasCoupon ? formatPercentBR(shipmentReturn.roi.percent) : "—"}
            hint={
              shipmentReturn.roi && hasCoupon
                ? `${formatNumberBR(shipmentReturn.roi.ratio, 2)}× o investido`
                : "Sem investimento ou sem cupom para comparar"
            }
          />
          <StatTile
            label="Conteúdos produzidos"
            value={String(shipmentReturn.contentTotal)}
            hint={summarizeContentCounts(shipmentReturn.contentCounts) || "Nenhum vinculado a este envio"}
          />
        </div>

        <div className="mb-8 grid gap-6 md:grid-cols-2">
          <Card>
            <h2 className="mb-3 text-base font-bold">Itens enviados</h2>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                  <th className="py-2 pr-2">Produto</th>
                  <th className="py-2 pr-2">Qtd.</th>
                  <th className="py-2 pr-2">Custo unit.</th>
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {shipment.items.map((item) => (
                  <tr key={item.id} className="border-b border-strike-border last:border-0">
                    <td className="py-2 pr-2">{item.product.title}</td>
                    <td className="py-2 pr-2">{item.quantity}</td>
                    <td className="py-2 pr-2">{formatBRL(Number(item.unitCost))}</td>
                    <td className="py-2 text-right">{formatBRL(item.quantity * Number(item.unitCost))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="text-strike-muted">
                  <td className="pt-2" colSpan={3}>
                    Frete
                  </td>
                  <td className="pt-2 text-right">{formatBRL(investment.shippingFee)}</td>
                </tr>
                <tr className="font-semibold">
                  <td className="pt-1" colSpan={3}>
                    Total
                  </td>
                  <td className="pt-1 text-right">{formatBRL(investment.total)}</td>
                </tr>
              </tfoot>
            </table>
          </Card>

          <Card>
            <h2 className="mb-1 text-base font-bold">Observação de retorno</h2>
            <p className="mb-3 text-sm text-strike-muted">
              Espaço livre da equipe: como foi o conteúdo, impressões, o que repetir ou evitar no próximo envio.
            </p>
            <form method="POST" action={`/api/admin/shipments/${shipment.id}/return-note`}>
              <input type="hidden" name="windowDays" value={windowDays} />
              <Textarea name="returnNote" rows={6} maxLength={2000} defaultValue={shipment.returnNote ?? ""} className="mb-3" />
              {saved === "1" && <p className="mb-3 text-sm font-medium text-strike-black">Observação salva.</p>}
              {error === "invalid" && <ErrorText>Não foi possível salvar. A observação tem no máximo 2000 caracteres.</ErrorText>}
              <Button type="submit">Salvar observação</Button>
            </form>
          </Card>
        </div>

        <Card>
          <h2 className="mb-1 text-base font-bold">Conteúdos vinculados a este envio</h2>
          <p className="mb-4 text-sm text-strike-muted">
            O influenciador vincula o conteúdo ao envio quando registra em &quot;Conteúdos&quot; no painel dele.
          </p>
          {shipment.contentPosts.length === 0 ? (
            <p className="text-sm text-strike-muted">Nenhum conteúdo vinculado ainda.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {shipment.contentPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-strike-border p-3"
                >
                  <div className="flex flex-col gap-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <ContentTypeBadge type={post.type} />
                      <span className="font-semibold">{CONTENT_NETWORK_LABELS[post.network]}</span>
                      <span className="text-strike-muted">{formatDateBR(post.publishedAt)}</span>
                      <ContentStatusBadge status={post.status} />
                    </div>
                    {post.url && (
                      <a href={post.url} target="_blank" rel="noreferrer" className="underline">
                        Abrir publicação
                      </a>
                    )}
                    {post.note && <span className="text-strike-muted">{post.note}</span>}
                  </div>
                  <ContentReviewActions
                    postId={post.id}
                    status={post.status}
                    returnTo={detailUrl}
                    podeEditar={podeEditar}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
