import { after, NextRequest, NextResponse } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { prisma } from "@/lib/prisma";
import { ehRoboOuPrevia } from "@/lib/links/robos";

/** Tamanho máximo guardado de cabeçalhos livres vindos de fora. */
const MAX_CABECALHO = 500;

function cortar(valor: string | null): string | null {
  return valor ? valor.slice(0, MAX_CABECALHO) : null;
}

/**
 * Link curto do influenciador: registra o clique e redireciona para a página
 * do produto com as UTMs. O redirecionamento nunca depende do registro do
 * clique: a gravação roda em after(), depois que a resposta saiu, e uma falha
 * nela só vai para o log. Robôs de prévia, buscadores e HEAD são
 * redirecionados normalmente, mas não contam (ver lib/links/robos.ts).
 *
 * Sem handler HEAD próprio: o Next responde HEAD com este GET, e
 * ehRoboOuPrevia descarta o método.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const utmLink = await prisma.utmLink.findUnique({
    where: { slug },
    include: { product: true },
  });

  if (!utmLink) {
    return redirecionar("/", 302);
  }

  const userAgent = request.headers.get("user-agent");
  if (!ehRoboOuPrevia(userAgent, request.method)) {
    const referrer = request.headers.get("referer");
    // after(): a Vercel mantém a função viva até o callback terminar, ao
    // contrário da promessa solta de antes, que podia ser cortada junto com a
    // resposta e perder o clique.
    after(async () => {
      try {
        await prisma.clickEvent.create({
          data: {
            utmLinkId: utmLink.id,
            referrer: cortar(referrer),
            userAgent: cortar(userAgent),
          },
        });
      } catch (erro) {
        console.error("Falha ao registrar clique do link curto", slug, erro);
      }
    });
  }

  const target = new URL(utmLink.product.onlineStoreUrl);
  target.searchParams.set("utm_source", utmLink.utmSource);
  target.searchParams.set("utm_medium", utmLink.utmMedium);
  target.searchParams.set("utm_campaign", utmLink.utmCampaign);

  return NextResponse.redirect(target, 302);
}
