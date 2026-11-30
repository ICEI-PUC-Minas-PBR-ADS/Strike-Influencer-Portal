import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card, Wordmark } from "@/components/ui";
import { tokenDeLoginDisponivel } from "@/lib/auth/magicLink";

// O token está na URL desta página: não vazar no cabeçalho Referer nem indexar.
export const metadata: Metadata = {
  title: "Entrar — Strike Influencer Portal",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

/**
 * Página intermediária do link de acesso por e-mail. Abrir esta página NÃO
 * consome o token: antivírus de e-mail que visitam links sozinhos não gastam
 * o acesso. Só o botão "Entrar" (POST para /api/login/verify) consome.
 */
export default async function EntrarComLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const disponivel = await tokenDeLoginDisponivel(token);

  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <div id="main-content" className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <Wordmark />
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-strike-muted">
            Portal do influenciador
          </p>
        </div>

        <Card>
          {disponivel ? (
            <form method="POST" action="/api/login/verify">
              <h1 className="mb-2 text-lg font-bold">Entrar no portal</h1>
              <p className="mb-4 text-sm text-strike-muted">
                Toque em Entrar para acessar seu painel. O link vale por 15 minutos e só pode ser
                usado uma vez.
              </p>
              <input type="hidden" name="token" value={token} />
              <Button type="submit" className="w-full">
                Entrar
              </Button>
            </form>
          ) : (
            <>
              <h1 className="mb-2 text-lg font-bold">Link vencido ou já usado</h1>
              <p className="mb-4 text-sm text-strike-muted">
                Este link de acesso não vale mais. Peça um novo na tela de login.
              </p>
              <Link
                href="/login"
                className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2"
              >
                Ir para o login
              </Link>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
