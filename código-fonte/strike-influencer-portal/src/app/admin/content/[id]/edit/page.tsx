import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentStatusBadge } from "@/components/shared/ContentBadges";
import { TopBar } from "@/components/layout/TopBar";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import { CONTENT_TYPE_POINTS } from "@/lib/analytics/contentPoints";
import { resolveReturnTo } from "@/lib/auth/returnTo";
import { verifyAdminSession } from "@/lib/auth/dal";
import {
  CONTENT_NETWORK_LABELS,
  CONTENT_NETWORKS,
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
} from "@/lib/content/labels";
import { getContentPostForAdminEdit } from "@/lib/content/queries";
import { formatDateKeyBrazil } from "@/lib/dates/dateRanges";
import { formatDateBR } from "@/lib/shared/format";
import { describeShipment } from "@/lib/shipments/describe";

/**
 * Gestor ou administrador confere e corrige um conteúdo registrado pelo
 * influenciador. "Salvar e marcar conferido" já libera o conteúdo para a
 * pontuação das Análises (só conteúdo conferido conta).
 */
export default async function EditContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; returnTo?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { id } = await params;
  const { error, returnTo: returnToParam } = await searchParams;
  const returnTo = resolveReturnTo(returnToParam ?? null, "/admin/", "/admin/content");

  const data = await getContentPostForAdminEdit(id);
  if (!data) notFound();
  const { post, products, shipments } = data;
  const conferido = post.status === "REVIEWED";

  return (
    <>
      <TopBar label="Admin">
        <Link href={returnTo} className="text-white/70 hover:text-white">
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-6 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold">Editar conteúdo</h1>
            <p className="text-sm text-strike-muted">
              De{" "}
              <Link
                href={`/admin/influencers/${post.influencer.id}/edit`}
                className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2"
              >
                {post.influencer.name}
              </Link>
              , registrado em {formatDateBR(post.createdAt)}
              {post.reviewedAt ? ` · conferido em ${formatDateBR(post.reviewedAt)}` : ""}
            </p>
          </div>
          <ContentStatusBadge status={post.status} />
        </div>

        <Card>
          <form method="POST" action={`/api/admin/content/${post.id}/update`} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="returnTo" value={returnTo} />
            <div>
              <Label htmlFor="type">Tipo</Label>
              <Select id="type" name="type" required defaultValue={post.type}>
                {CONTENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {CONTENT_TYPE_LABELS[type]} ({CONTENT_TYPE_POINTS[type]} pts)
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="network">Rede</Label>
              <Select id="network" name="network" required defaultValue={post.network}>
                {CONTENT_NETWORKS.map((network) => (
                  <option key={network} value={network}>
                    {CONTENT_NETWORK_LABELS[network]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="publishedAt">Data da publicação</Label>
              <Input
                id="publishedAt"
                name="publishedAt"
                type="date"
                required
                defaultValue={formatDateKeyBrazil(post.publishedAt)}
              />
            </div>
            <div>
              <Label htmlFor="url">Link da publicação (opcional)</Label>
              <Input id="url" name="url" type="url" inputMode="url" placeholder="https://" defaultValue={post.url ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="productId">Modelo mostrado (opcional)</Label>
              <Select id="productId" name="productId" defaultValue={post.productId ?? ""}>
                <option value="">Sem modelo específico</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="shipmentId">Envio relacionado (opcional)</Label>
              <Select id="shipmentId" name="shipmentId" defaultValue={post.shipmentId ?? ""}>
                <option value="">Nenhum</option>
                {shipments.map((shipment) => (
                  <option key={shipment.id} value={shipment.id}>
                    {describeShipment(shipment)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="note">Observação (opcional)</Label>
              <Textarea id="note" name="note" rows={2} maxLength={500} defaultValue={post.note ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-3 text-xs text-strike-muted">
                Só conteúdo conferido entra na pontuação das Análises, pela data da publicação: reel{" "}
                {CONTENT_TYPE_POINTS.REEL} pts, post {CONTENT_TYPE_POINTS.POST}, story {CONTENT_TYPE_POINTS.STORY}.
              </p>
              {error === "invalid" && (
                <ErrorText>
                  Confira os campos. O link, se informado, precisa começar com http:// ou https://, e o envio precisa
                  ser deste influenciador.
                </ErrorText>
              )}
              {/* "Salvar" vem primeiro: Enter num campo usa o primeiro botão e não deve conferir sem querer. */}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant={conferido ? "primary" : "ghost"}>
                  Salvar
                </Button>
                {!conferido && (
                  <Button type="submit" name="conferir" value="1">
                    Salvar e marcar conferido
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
