import Link from "next/link";
import { TopBar } from "@/components/layout/TopBar";
import { Button, Card, ErrorText, Input, Label, Select, Textarea } from "@/components/ui";
import { CONTENT_TYPE_POINTS } from "@/lib/analytics/contentPoints";
import { verifyAdminSession } from "@/lib/auth/dal";
import {
  CONTENT_NETWORK_LABELS,
  CONTENT_NETWORKS,
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
} from "@/lib/content/labels";
import { getAdminContentFormOptions } from "@/lib/content/queries";
import { formatDateKeyBrazil } from "@/lib/dates/dateRanges";
import { describeShipment } from "@/lib/shipments/describe";

/**
 * Gestor ou dono registra um conteúdo em nome do influenciador. Registrado
 * pela equipe, o conteúdo já nasce conferido e conta na pontuação e nas metas.
 * É o caminho enquanto o registro pelo influenciador está oculto
 * (lib/content/feature.ts).
 */
export default async function NewAdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; influencerId?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { error, influencerId } = await searchParams;
  const { influencers, products, shipments: todosOsEnvios } = await getAdminContentFormOptions();
  // Vindo do perfil (?influencerId=), o influenciador já chega escolhido e a
  // lista de envios mostra só os dele, sem o nome repetido em cada opção.
  const escolhido = influencerId ? influencers.find((influencer) => influencer.id === influencerId) : undefined;
  const shipments = escolhido ? todosOsEnvios.filter((shipment) => shipment.influencerId === escolhido.id) : todosOsEnvios;

  return (
    <>
      <TopBar label="Admin">
        <Link
          href={escolhido ? `/admin/influencers/${escolhido.id}/edit` : "/admin/content"}
          className="topbar-secundaria"
        >
          ← Voltar
        </Link>
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-6 py-8">
        <h1 className="mb-1 text-lg font-bold">Registrar conteúdo</h1>
        <p className="mb-4 text-sm text-strike-muted">
          Para posts, stories e reels que o influenciador publicou. Registrado pela equipe, o conteúdo já entra
          conferido: conta na pontuação das Análises, nas metas e vira uma anilha na barra de carga que o influenciador
          vê em Conquistas.
        </p>
        <Card>
          <form method="POST" action="/api/admin/content" className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="influencerId">Influenciador</Label>
              <Select id="influencerId" name="influencerId" required defaultValue={escolhido?.id ?? ""}>
                <option value="" disabled>
                  Selecione…
                </option>
                {influencers.map((influencer) => (
                  <option key={influencer.id} value={influencer.id}>
                    {influencer.status === "INACTIVE" ? `${influencer.name} (inativo)` : influencer.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="type">Tipo</Label>
              <Select id="type" name="type" required defaultValue="REEL">
                {CONTENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {CONTENT_TYPE_LABELS[type]} ({CONTENT_TYPE_POINTS[type]} pts)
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
                    {escolhido ? describeShipment(shipment) : `${shipment.influencer.name} · ${describeShipment(shipment)}`}
                  </option>
                ))}
              </Select>
              <p className="mt-1 text-xs text-strike-muted">
                {escolhido
                  ? `Só os envios de ${escolhido.name}. Ligar o conteúdo ao envio mostra para o influenciador o que a peça virou.`
                  : "O envio precisa ser do mesmo influenciador. Ligar o conteúdo ao envio mostra para o influenciador o que a peça virou."}
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="note">Observação (opcional)</Label>
              <Textarea id="note" name="note" rows={2} maxLength={500} />
            </div>
            <div className="sm:col-span-2">
              {error === "invalid" && (
                <ErrorText>
                  Confira os campos. O link, se informado, precisa começar com http:// ou https://, e o envio precisa
                  ser do influenciador escolhido.
                </ErrorText>
              )}
              <Button type="submit" className="w-full sm:w-auto">
                Registrar conteúdo
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
