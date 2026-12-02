import Image from "next/image";
import { Button, Card, ErrorText, Input, Label } from "@/components/ui";
import { isDemoMode } from "@/lib/demo/demoMode";

export default async function InfluencerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const { sent, error } = await searchParams;
  const demo = isDemoMode();

  return (
    <div className="flex flex-1 flex-wrap">
      {/* Novo visual: painel escuro da marca à esquerda; no celular ele fica em cima. */}
      <section className="flex min-w-0 flex-[1_1_520px] flex-col justify-between gap-10 bg-strike-night p-8 text-strike-white sm:p-14">
        <Image
          src="/strike-logo.png"
          alt="Strike"
          width={544}
          height={220}
          className="h-7 w-auto self-start"
          priority
        />
        <div className="flex flex-col gap-4">
          <span className="text-sm font-bold uppercase tracking-[0.16em] text-strike-yellow">
            For real lifters
          </span>
          <p className="text-[clamp(2.25rem,4.4vw,4rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
            Portal do
            <br />
            influenciador
          </p>
        </div>
        <span className="text-sm text-white/50">strikeco.com.br</span>
      </section>

      <section className="flex min-w-0 flex-[1_1_440px] items-center justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          {sent ? (
            <Card>
              <h1 className="mb-2 text-2xl font-extrabold uppercase tracking-tight">Verifique seu email</h1>
              <p className="text-sm text-strike-muted">
                Se esse email estiver cadastrado, enviamos um link de acesso. Ele expira em 15
                minutos e só pode ser usado uma vez.
              </p>
            </Card>
          ) : (
            <>
              <h1 className="mb-6 text-4xl font-extrabold uppercase leading-none tracking-tight">Entrar</h1>
              <form method="POST" action="/api/login">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" autoFocus required className="mb-4" />
                <Label htmlFor="password">{demo ? "Senha" : "Senha (opcional)"}</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required={demo}
                  className="mb-1.5"
                  aria-invalid={error === "invalid" || error === "password_required" || undefined}
                  aria-describedby={
                    error === "invalid" || error === "password_required" ? "erro-login" : undefined
                  }
                />
                <p className="mb-5 text-sm text-strike-muted">
                  {demo
                    ? "Use a senha que a equipe da Strike passou para você."
                    : "Deixe em branco para receber um link de acesso por email."}
                </p>
                {error === "password_required" && (
                  <ErrorText id="erro-login">
                    Informe a senha: o acesso por link de email não está disponível.
                  </ErrorText>
                )}
                {error === "expired" && (
                  <ErrorText>Esse link expirou ou já foi usado. Peça um novo abaixo.</ErrorText>
                )}
                {error === "invalid" && <ErrorText id="erro-login">Email ou senha incorretos.</ErrorText>}
                {error === "envio" && (
                  <ErrorText>
                    Não conseguimos enviar o e-mail agora. Tente de novo em alguns minutos ou entre
                    com a sua senha, se tiver uma.
                  </ErrorText>
                )}
                {error === "bloqueado" && (
                  <ErrorText>Muitas tentativas. Aguarde 15 minutos e tente de novo.</ErrorText>
                )}
                <Button type="submit" variant="secondary" className="min-h-12 w-full text-base">
                  Entrar
                </Button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
