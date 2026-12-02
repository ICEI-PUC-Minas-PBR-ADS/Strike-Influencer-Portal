import Link from "next/link";
import { AdminNav } from "@/components/layout/AdminNav";
import { ContentReviewActions } from "@/components/admin/ContentReviewActions";
import { ContentProductBadge, ContentStatusBadge, ContentTypeBadge } from "@/components/shared/ContentBadges";
import { TopBar } from "@/components/layout/TopBar";
import { Pagination } from "@/components/shared/Pagination";
import { Button, Select } from "@/components/ui";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { CONTENT_NETWORK_LABELS } from "@/lib/content/labels";
import { verifyAdminSession } from "@/lib/auth/dal";
import { temNivel } from "@/lib/auth/adminRoles";
import { formatDateBR } from "@/lib/shared/format";
import { getAdminContentData } from "@/lib/content/queries";

type StatusFilter = "pending" | "all";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; influencerId?: string; page?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const podeEditar = temNivel(sessao.role, "MANAGER");

  const { status: statusParam, influencerId, page } = await searchParams;
  const statusFilter: StatusFilter = statusParam === "all" ? "all" : "pending";

  const [{ influencers, posts, pagina }, navCounts] = await Promise.all([
    getAdminContentData({ statusFilter, influencerId, page }),
    getAdminNavCounts(),
  ]);

  const query = new URLSearchParams();
  query.set("status", statusFilter);
  if (influencerId) query.set("influencerId", influencerId);
  if (pagina.page > 1) query.set("page", String(pagina.page));
  const returnTo = `/admin/content?${query.toString()}`;

  return (
    <>
      <TopBar label="Admin">
        {podeEditar && <Link href="/admin/content/new">+ Registrar conteúdo</Link>}
        <AdminNav sessao={sessao} active="/admin/content" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Conteúdos publicados</h1>
            <p className="text-sm text-strike-muted">
              Registrados pela equipe (já entram conferidos) ou pelos influenciadores, quando o registro está aberto
              para eles. Só conteúdo conferido conta na pontuação e nas metas.
            </p>
          </div>
          <form method="GET" className="flex flex-wrap items-center gap-2">
            <fieldset className="segmentado">
              <legend className="sr-only">Status</legend>
              <label>
                <input type="radio" name="status" value="pending" defaultChecked={statusFilter === "pending"} className="sr-only" />
                <span>Aguardando conferência</span>
              </label>
              <label>
                <input type="radio" name="status" value="all" defaultChecked={statusFilter === "all"} className="sr-only" />
                <span>Todos</span>
              </label>
            </fieldset>
            <Select name="influencerId" defaultValue={influencerId ?? ""} className="!w-auto">
              <option value="">Todos os influenciadores</option>
              {influencers.map((influencer) => (
                <option key={influencer.id} value={influencer.id}>
                  {influencer.name}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
              Filtrar
            </Button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                <th className="px-3 py-3">Publicado em</th>
                <th className="px-3 py-3">Influenciador</th>
                <th className="px-3 py-3">Tipo</th>
                <th className="px-3 py-3">Rede</th>
                <th className="px-3 py-3">Modelo</th>
                <th className="px-3 py-3">Link</th>
                <th className="px-3 py-3">Envio</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-b border-strike-border last:border-0 align-top">
                  <td className="px-3 py-3 whitespace-nowrap">{formatDateBR(post.publishedAt)}</td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/admin/influencers/${post.influencer.id}/edit`}
                      className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2 hover:text-strike-muted"
                    >
                      {post.influencer.name}
                    </Link>
                    {post.note && <div className="mt-1 max-w-xs text-xs text-strike-muted">{post.note}</div>}
                  </td>
                  <td className="px-3 py-3">
                    <ContentTypeBadge type={post.type} />
                  </td>
                  <td className="px-3 py-3">{CONTENT_NETWORK_LABELS[post.network]}</td>
                  <td className="px-3 py-3">
                    <ContentProductBadge title={post.product?.title} />
                  </td>
                  <td className="px-3 py-3">
                    {post.url ? (
                      <a href={post.url} target="_blank" rel="noreferrer" className="underline">
                        Abrir
                      </a>
                    ) : (
                      <span className="text-strike-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {post.shipment ? (
                      <Link href={`/admin/shipments/${post.shipment.id}`} className="underline">
                        {formatDateBR(post.shipment.shippedAt)}
                        {post.shipment.collection ? ` · ${post.shipment.collection.name}` : ""}
                      </Link>
                    ) : (
                      <span className="text-strike-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <ContentStatusBadge status={post.status} />
                  </td>
                  <td className="px-3 py-3">
                    <ContentReviewActions
                      postId={post.id}
                      status={post.status}
                      returnTo={returnTo}
                      podeEditar={podeEditar}
                    />
                  </td>
                </tr>
              ))}
              {posts.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-strike-muted">
                    {statusFilter === "pending" ? "Nenhum conteúdo aguardando conferência." : "Nenhum conteúdo registrado."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagina={pagina} basePath="/admin/content" params={{ status: statusFilter, influencerId }} />
      </div>
    </>
  );
}
