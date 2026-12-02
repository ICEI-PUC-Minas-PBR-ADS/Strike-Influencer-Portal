import { verifyInfluencerSession } from "@/lib/auth/dal";
import { getTutorialVideos } from "@/lib/videos/queries";
import { getEmbedUrl } from "@/lib/shared/videoEmbed";
import { Card } from "@/components/ui";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";

/** Cada tela do painel em uma frase, na ordem do menu. */
function telasDoPortal(registroAberto: boolean) {
  return [
    { nome: "Painel", texto: "Suas vendas com o cupom, a comissão do mês e se ela já foi paga." },
    {
      nome: "Conquistas",
      texto:
        "A carga do mês: cada conteúdo conferido pela equipe vira uma anilha na sua barra. Também mostra as peças que você recebeu e as comissões pagas.",
    },
    { nome: "Meus links", texto: "Links dos produtos para a bio e os stories, com a contagem de cliques." },
    ...(registroAberto ? [{ nome: "Conteúdos", texto: "Registre o que você postou para a equipe conferir." }] : []),
    { nome: "Senha", texto: "Crie uma senha para entrar direto, sem esperar o link por e-mail." },
  ];
}

export default async function InfluencerVideosPage() {
  await verifyInfluencerSession();

  const videos = await getTutorialVideos();

  return (
    <>
      <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <h1 className="mb-1 text-2xl font-bold">Como usar o portal</h1>
        <p className="mb-6 text-sm text-strike-muted">
          O portal em um minuto e, logo abaixo, vídeos rápidos da equipe da Strike.
        </p>

        <Card className="mb-8">
          <dl className="divide-y divide-strike-border">
            {telasDoPortal(conteudoDoInfluenciadorAtivo()).map((tela) => (
              <div key={tela.nome} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
                <dt className="font-bold">{tela.nome}</dt>
                <dd className="text-sm text-strike-muted">{tela.texto}</dd>
              </div>
            ))}
          </dl>
        </Card>

        {videos.length === 0 ? (
          <Card className="text-center text-strike-muted">
            Os vídeos da equipe aparecem aqui assim que forem publicados.
          </Card>
        ) : (
          <div className="flex flex-col gap-6">
            {videos.map((video) => {
              const embedUrl = getEmbedUrl(video.url);
              return (
                <Card key={video.id}>
                  <h2 className="mb-2 text-base font-bold">{video.title}</h2>
                  <div className="mb-2 aspect-video overflow-hidden rounded-md bg-strike-black">
                    {embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full"
                      />
                    ) : (
                      // eslint-disable-next-line jsx-a11y/media-has-caption
                      <video src={video.url} controls className="h-full w-full" />
                    )}
                  </div>
                  {video.description && (
                    <p className="text-sm text-strike-muted">{video.description}</p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
