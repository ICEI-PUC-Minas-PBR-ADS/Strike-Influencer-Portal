import { verifyInfluencerSession } from "@/lib/auth/dal";
import { getInfluencerLinksData } from "@/lib/influencers/queries";
import { CopyButton } from "@/components/shared/CopyButton";
import { Button, ErrorText, Label, Select } from "@/components/ui";

export default async function InfluencerLinksPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await verifyInfluencerSession();
  const { error } = await searchParams;

  const { products, links } = await getInfluencerLinksData(session.influencerId);

  const appBaseUrl = process.env.APP_BASE_URL ?? "";

  return (
    <>
      <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <h1 className="mb-2 text-2xl font-bold">Seus links de produtos</h1>
        <p className="mb-6 max-w-2xl text-sm text-strike-muted">
          Escolha um produto e gere um link só seu para a bio, os stories ou o direct. Cada clique aparece aqui. A venda
          conta pelo seu cupom, então lembre quem clicar de usar o cupom na compra.
        </p>

        <form
          method="POST"
          action="/api/dashboard/links"
          className="mb-2 flex flex-wrap items-end gap-3"
        >
          <div className="min-w-[240px] flex-1">
            <Label htmlFor="productId">Produto</Label>
            <Select id="productId" name="productId" required>
              <option value="">Selecione um produto…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit">Gerar link</Button>
        </form>
        {error && <ErrorText>Não foi possível gerar o link. Tente novamente.</ErrorText>}

        <div className="mt-6 hidden overflow-x-auto rounded-lg border border-strike-border bg-strike-white md:block">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3">Link</th>
                <th className="px-4 py-3">Cliques</th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => {
                const shortUrl = `${appBaseUrl}/l/${link.slug}`;
                return (
                  <tr key={link.id} className="border-b border-strike-border last:border-0">
                    <td className="px-4 py-3">{link.product.title}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex flex-wrap items-center gap-2">
                        <a
                          id={`link-${link.id}`}
                          href={shortUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-strike-black underline decoration-strike-yellow decoration-2 underline-offset-2 hover:text-strike-muted"
                        >
                          {shortUrl}
                        </a>
                        <CopyButton
                          text={shortUrl}
                          label={`Copiar link de ${link.product.title}`}
                          targetId={`link-${link.id}`}
                        />
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{link._count.clickEvents}</td>
                  </tr>
                );
              })}
              {links.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-strike-muted">
                    Nenhum link ainda. Escolha um produto acima e toque em Gerar link.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile: cards com os mesmos dados e o mesmo botão de copiar */}
        <div className="mt-6 flex flex-col gap-3 md:hidden">
          {links.map((link) => {
            const shortUrl = `${appBaseUrl}/l/${link.slug}`;
            return (
              <div key={link.id} className="rounded-lg border border-strike-border bg-strike-white p-4 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{link.product.title}</span>
                  <span className="whitespace-nowrap text-xs text-strike-muted">
                    {link._count.clickEvents} clique{link._count.clickEvents === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a
                    id={`link-m-${link.id}`}
                    href={shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all text-strike-black underline decoration-strike-yellow decoration-2 underline-offset-2"
                  >
                    {shortUrl}
                  </a>
                  <CopyButton
                    text={shortUrl}
                    label={`Copiar link de ${link.product.title}`}
                    targetId={`link-m-${link.id}`}
                  />
                </div>
              </div>
            );
          })}
          {links.length === 0 && (
            <div className="rounded-lg border border-strike-border bg-strike-white p-6 text-center text-strike-muted">
              Nenhum link ainda. Escolha um produto acima e toque em Gerar link.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
