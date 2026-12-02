import Image from "next/image";
import Link from "next/link";
import { BRAZIL_STATES, SHIRT_SIZES } from "@/lib/shared/brazilStates";
import { Button, ErrorText, Input, Label, Select } from "@/components/ui";

export default async function InscricaoPage({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; error?: string }>;
}) {
  const { enviado, error } = await searchParams;

  return (
    <div className="flex flex-1 flex-wrap">
      <section className="flex min-w-0 flex-[1_1_420px] flex-col justify-between gap-10 bg-strike-night p-8 text-strike-white sm:p-14">
        <Link href="/" className="self-start" aria-label="Início do portal">
          <Image src="/strike-logo.png" alt="Strike" width={544} height={220} className="h-7 w-auto" priority />
        </Link>
        <div className="flex flex-col gap-5">
          <span className="text-sm font-bold uppercase tracking-[0.16em] text-strike-yellow">Quero ser influenciador</span>
          <p className="text-[clamp(2.5rem,5vw,4.5rem)] font-extrabold uppercase leading-[0.9] tracking-tight">
            Faça parte
            <br />
            do time.
          </p>
          <ul className="flex flex-col gap-2 text-base text-white/80">
            <li>Cupom de desconto com o seu nome</li>
            <li>Comissão sobre cada venda com o seu cupom</li>
            <li>Painel com as suas vendas e pagamentos</li>
          </ul>
        </div>
        <span className="text-sm text-white/50">strikeco.com.br</span>
      </section>

      <section id="main-content" className="flex min-w-0 flex-[1_1_560px] justify-center px-5 py-12 sm:px-12">
        <div className="w-full max-w-xl">
          {enviado ? (
            <div className="rounded-[10px] border border-strike-border bg-strike-white p-6">
              <h1 className="mb-3 text-3xl font-extrabold uppercase leading-none tracking-tight">Recebemos sua solicitação</h1>
              <p className="text-base text-strike-muted">
                Se este e-mail puder ser cadastrado, você receberá as instruções nele assim que
                nossa equipe analisar as informações.
              </p>
            </div>
          ) : (
            <>
              <h1 className="mb-2 text-4xl font-extrabold uppercase leading-none tracking-tight">Inscrição</h1>
              <p className="mb-8 text-sm text-strike-muted">
                Leva poucos minutos. A equipe analisa cada perfil e responde por e-mail.
              </p>
              <form method="POST" action="/api/influencers/apply" className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input id="name" name="name" required className="mb-4" />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required className="mb-4" />
                </div>
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" name="phone" required placeholder="(11) 91234-5678" className="mb-4" />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="instagram">Seu @ no Instagram</Label>
                  <Input
                    id="instagram"
                    name="instagram"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="@seuperfil"
                    className="mb-1"
                    aria-invalid={error === "instagram" || undefined}
                    aria-describedby={error === "instagram" ? "erro-instagram" : undefined}
                  />
                  <p className="mb-4 text-xs text-strike-muted">
                    É por ele que nossa equipe conhece o seu conteúdo. Pode colar o link do perfil.
                  </p>
                </div>
                <div>
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    id="cpf"
                    name="cpf"
                    required
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    className="mb-4"
                    aria-invalid={error === "cpf" || undefined}
                    aria-describedby={error === "cpf" ? "erro-cpf" : undefined}
                  />
                </div>
                <div>
                  <Label htmlFor="shirtSize">Tamanho de camiseta</Label>
                  <Select id="shirtSize" name="shirtSize" required defaultValue="" className="mb-4">
                    <option value="" disabled>
                      Selecione…
                    </option>
                    {SHIRT_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="addressStreet">Endereço</Label>
                  <Input id="addressStreet" name="addressStreet" required placeholder="Rua / Avenida" className="mb-2" />
                  <div className="mb-4 flex gap-2">
                    <Input name="addressNumber" required placeholder="Número" aria-label="Número" className="!w-28" />
                    <Input
                      name="addressComplement"
                      placeholder="Complemento (apto, bloco, etc. — opcional)"
                      aria-label="Complemento"
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="addressNeighborhood">Bairro</Label>
                  <Input id="addressNeighborhood" name="addressNeighborhood" required className="mb-4" />
                </div>
                <div>
                  <Label htmlFor="addressZip">CEP</Label>
                  <Input id="addressZip" name="addressZip" required placeholder="00000-000" className="mb-4" />
                </div>
                <div className="mb-4 flex gap-2 sm:col-span-2">
                  <Input name="addressCity" required placeholder="Cidade" aria-label="Cidade" className="flex-1" />
                  <Select name="addressState" required defaultValue="" aria-label="UF" className="!w-28">
                    <option value="" disabled>
                      UF
                    </option>
                    {BRAZIL_STATES.map(([uf]) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="desiredCouponCode">Cupom desejado</Label>
                  <Input
                    id="desiredCouponCode"
                    name="desiredCouponCode"
                    required
                    placeholder="ex: MARIA10"
                    className="mb-1"
                  />
                  <p className="mb-4 text-xs text-strike-muted">
                    O código que seus seguidores vão usar para ganhar desconto. Sujeito à aprovação e
                    disponibilidade.
                  </p>
                </div>

                <label className="mb-4 flex items-start gap-2 text-sm sm:col-span-2">
                  <input
                    type="checkbox"
                    name="aceitePrivacidade"
                    required
                    className="mt-1"
                    aria-invalid={error === "consentimento" || undefined}
                    aria-describedby={error === "consentimento" ? "erro-consentimento" : undefined}
                  />
                  <span>
                    Li e aceito a{" "}
                    <Link
                      href="/privacidade"
                      target="_blank"
                      rel="noopener"
                      className="font-medium underline decoration-strike-yellow decoration-2 underline-offset-2"
                    >
                      política de privacidade
                    </Link>{" "}
                    e autorizo o uso dos meus dados para a análise da inscrição e, se aprovada, para o
                    programa de influenciadores da Strike.
                  </span>
                </label>

                <div className="sm:col-span-2">
                  {error === "cpf" && (
                    <ErrorText id="erro-cpf">CPF inválido. Confira os números e tente novamente.</ErrorText>
                  )}
                  {error === "instagram" && (
                    <ErrorText id="erro-instagram">
                      Confira o @ do Instagram: use só letras, números, ponto, traço ou sublinhado.
                    </ErrorText>
                  )}
                  {error === "consentimento" && (
                    <ErrorText id="erro-consentimento">
                      Para se inscrever, é preciso aceitar a política de privacidade.
                    </ErrorText>
                  )}
                  {error === "invalid" && <ErrorText>Confira os campos e tente novamente.</ErrorText>}
                  {error === "bloqueado" && (
                    <ErrorText>Muitos cadastros deste endereço. Tente de novo em uma hora.</ErrorText>
                  )}

                  <Button type="submit" variant="secondary" className="w-full">
                    Enviar cadastro
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
