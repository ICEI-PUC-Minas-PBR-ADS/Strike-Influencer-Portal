import { ContentProductBadge, ContentStatusBadge, ContentTypeBadge } from "@/components/shared/ContentBadges";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import {
  CONTENT_NETWORK_LABELS,
  CONTENT_NETWORKS,
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
} from "@/lib/content/labels";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { formatDateKeyBrazil } from "@/lib/dates/dateRanges";
import { formatDateBR } from "@/lib/shared/format";
import { getInfluencerContentData } from "@/lib/content/queries";
import { describeShipment } from "@/lib/shipments/describe";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { notFound } from "next/navigation";

export default async function InfluencerContentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await verifyInfluencerSession();
  // Oculto para o influenciador por enquanto: a equipe registra em nome dele (lib/content/feature.ts).
  if (!conteudoDoInfluenciadorAtivo()) notFound();
  const { error } = await searchParams;

  const { shipments, products, posts } = await getInfluencerContentData(session.influencerId);

  return (
    <>
      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <h1 className="mb-1 text-2xl font-bold">Seus conteúdos</h1>
        <p className="mb-6 text-sm text-strike-muted">
          Registre aqui cada post, story ou reel que você publicou com produtos da Strike. A equipe confere e
          acompanha o resultado de cada envio. Depois de conferido, o conteúdo passa a contar na avaliação do seu
          desempenho.
        </p>

        <Card className="mb-8">
          <h2 className="mb-4 text-base font-bold">Registrar conteúdo</h2>
          <form method="POST" action="/api/dashboard/content" className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="type">Tipo</Label>
              <Select id="type" name="type" required defaultValue="POST">
                {CONTENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {CONTENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="network">Rede</Label>
              <Select id="network" name="network" required defaultValue="INSTAGRAM">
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
                defaultValue={formatDateKeyBrazil(new Date())}
              />
            </div>
            <div>
              <Label htmlFor="url">Link da publicação (opcional)</Label>
              <Input id="url" name="url" type="url" inputMode="url" placeholder="https://" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="productId">Modelo mostrado (opcional)</Label>
              <Select id="productId" name="productId" defaultValue="">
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
              <Select id="shipmentId" name="shipmentId" defaultValue="">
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
              <Textarea
                id="note"
                name="note"
                rows={2}
                maxLength={500}
                placeholder="Ex.: mostrei a camiseta no look do dia"
              />
            </div>
            <div className="sm:col-span-2">
              {error === "invalid" && (
                <ErrorText>Confira os campos. O link, se informado, precisa começar com http:// ou https://.</ErrorText>
              )}
              <Button type="submit" className="w-full sm:w-auto">
                Registrar conteúdo
              </Button>
            </div>
          </form>
        </Card>

        <h2 className="mb-3 text-base font-bold">Registrados ({posts.length})</h2>
        {posts.length === 0 ? (
          <Card className="text-center text-strike-muted">Você ainda não registrou nenhum conteúdo.</Card>
        ) : (
          <div className="flex flex-col gap-3">
            {posts.map((post) => (
              <Card key={post.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ContentTypeBadge type={post.type} />
                    <span className="text-sm font-semibold">{CONTENT_NETWORK_LABELS[post.network]}</span>
                    <span className="text-sm text-strike-muted">{formatDateBR(post.publishedAt)}</span>
                    <ContentProductBadge title={post.product?.title} />
                  </div>
                  <ContentStatusBadge status={post.status} />
                </div>
                <div className="mt-2 flex flex-col gap-1 text-sm">
                  {post.url && (
                    <a href={post.url} target="_blank" rel="noreferrer" className="font-medium underline">
                      Abrir publicação
                    </a>
                  )}
                  {post.shipment && (
                    <span className="text-strike-muted">
                      Envio de {formatDateBR(post.shipment.shippedAt)}
                      {post.shipment.collection ? ` · ${post.shipment.collection.name}` : ""}
                    </span>
                  )}
                  {post.note && <p className="text-strike-muted">{post.note}</p>}
                </div>
                {post.status === "PENDING_REVIEW" && (
                  <div className="mt-3">
                    <ConfirmButton
                      action={`/api/dashboard/content/${post.id}/delete`}
                      confirmText="Excluir este conteúdo?"
                      className="px-3 py-1 text-xs"
                    >
                      Excluir
                    </ConfirmButton>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
