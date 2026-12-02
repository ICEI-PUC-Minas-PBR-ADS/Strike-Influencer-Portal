import { verifyAdminSession } from "@/lib/auth/dal";
import { getTutorialVideos } from "@/lib/videos/queries";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { ConfirmButton } from "@/components/shared/ConfirmButton";
import { Button, Card, ErrorText, Input, Label, Textarea } from "@/components/ui";

/** Vídeos tutoriais: formulário à esquerda, a biblioteca à direita (empilha no celular). */
export default async function AdminVideosPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sessao = await verifyAdminSession();
  const { error } = await searchParams;

  const [videos, navCounts] = await Promise.all([getTutorialVideos(), getAdminNavCounts()]);

  return (
    <>
      <TopBar label="Admin">
        <AdminNav sessao={sessao} active="/admin/videos" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1>Vídeos tutoriais</h1>
          <p className="mt-1 text-sm text-strike-muted">Aparecem no painel dos influenciadores, na aba Vídeos.</p>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card>
            <h2 className="mb-4 text-base">Adicionar vídeo</h2>
            <form method="POST" action="/api/admin/videos">
              <Label htmlFor="title">Título</Label>
              <Input id="title" name="title" required className="mb-4" />

              <Label htmlFor="url">Link do vídeo (YouTube, Vimeo ou arquivo .mp4)</Label>
              <Input id="url" name="url" type="url" required className="mb-4" />

              <Label htmlFor="description">Descrição (opcional)</Label>
              <Textarea id="description" name="description" rows={3} className="mb-4" />

              {error === "invalid" && <ErrorText>Confira os campos e tente novamente.</ErrorText>}

              <Button type="submit" className="w-full sm:w-auto">
                Adicionar vídeo
              </Button>
            </form>
          </Card>

          <section aria-labelledby="na-biblioteca" className="min-w-0">
            <h2 id="na-biblioteca" className="mb-3 text-base">{`Na biblioteca (${videos.length})`}</h2>
            <div className="overflow-x-auto rounded-[10px] border border-strike-border bg-strike-white">
              <table className="w-full min-w-[480px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                    <th className="px-4 py-3">Título</th>
                    <th className="px-4 py-3">Link</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {videos.map((video) => (
                    <tr key={video.id} className="border-b border-strike-border last:border-0">
                      <td className="px-4 py-3 font-medium">{video.title}</td>
                      <td className="max-w-[260px] truncate px-4 py-3 text-strike-muted">
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-strike-yellow decoration-2 underline-offset-2"
                        >
                          {video.url}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ConfirmButton
                          action={`/api/admin/videos/${video.id}/delete`}
                          confirmText={`Remover o vídeo "${video.title}"?`}
                          className="px-2 py-1 text-xs"
                        >
                          Remover
                        </ConfirmButton>
                      </td>
                    </tr>
                  ))}
                  {videos.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-strike-muted">
                        Nenhum vídeo ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
