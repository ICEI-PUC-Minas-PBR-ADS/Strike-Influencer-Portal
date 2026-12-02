import Image from "next/image";
import { Button, ErrorText, Input, Label } from "@/components/ui";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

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
            Painel administrativo
          </span>
          <p className="text-[clamp(2.5rem,5.6vw,5.25rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
            For real
            <br />
            lifters.
          </p>
        </div>
        <span className="text-sm text-white/50">strikeco.com.br</span>
      </section>

      <section className="flex min-w-0 flex-[1_1_440px] items-center justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <h1 className="mb-6 text-4xl font-extrabold uppercase leading-none tracking-tight">Entrar</h1>
          <form method="POST" action="/api/admin/login">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" autoFocus required className="mb-4" />
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              className="mb-5"
            />
            {error === "bloqueado" ? (
              <ErrorText>Muitas tentativas. Aguarde 15 minutos e tente de novo.</ErrorText>
            ) : (
              error && <ErrorText>E-mail ou senha incorretos.</ErrorText>
            )}
            <Button type="submit" variant="secondary" className="min-h-12 w-full text-base">
              Entrar
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
