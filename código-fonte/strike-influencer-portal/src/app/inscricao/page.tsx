import Link from "next/link";
import { BRAZIL_STATES, SHIRT_SIZES } from "@/lib/shared/brazilStates";
import { Button, Card, ErrorText, Input, Label, Select, Wordmark } from "@/components/ui";

export default async function InscricaoPage({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; error?: string }>;
}) {
  const { enviado, error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Wordmark />
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-strike-muted">
            Quero ser influenciador
          </p>
        </div>

        {enviado ? (
          <Card>
            <h1 className="mb-2 text-lg font-bold">Recebemos sua solicitação</h1>
            <p className="text-sm text-strike-muted">
              Se este e-mail puder ser cadastrado, você receberá as instruções nele assim que
              nossa equipe analisar as informações.
            </p>
          </Card>
        ) : (
          <Card>
            <form method="POST" action="/api/influencers/apply">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required className="mb-4" />

              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required className="mb-4" />

              <Label htmlFor="phone">Telefone</Label>
              <Input id="phone" name="phone" required placeholder="(11) 91234-5678" className="mb-4" />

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

              <Label htmlFor="addressStreet">Endereço</Label>
              <Input
                id="addressStreet"
                name="addressStreet"
                required
                placeholder="Rua / Avenida"
                className="mb-2"
              />
              <div className="mb-2 flex gap-2">
                <Input name="addressNumber" required placeholder="Número" className="!w-24" />
                <Input
                  name="addressComplement"
                  placeholder="Complemento (apto, bloco, etc. — opcional)"
                  className="flex-1"
                />
              </div>
              <Label htmlFor="addressNeighborhood">Bairro</Label>
              <Input
                id="addressNeighborhood"
                name="addressNeighborhood"
                required
                className="mb-4"
              />
              <div className="mb-4 flex gap-2">
                <Input name="addressCity" required placeholder="Cidade" className="flex-1" />
                <Select name="addressState" required defaultValue="" className="!w-28">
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
              <Label htmlFor="addressZip">CEP</Label>
              <Input id="addressZip" name="addressZip" required placeholder="00000-000" className="mb-4" />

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

              <label className="mb-4 flex items-start gap-2 text-sm">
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

              {error === "cpf" && (
                <ErrorText id="erro-cpf">CPF inválido. Confira os números e tente novamente.</ErrorText>
              )}
              {error === "consentimento" && (
                <ErrorText id="erro-consentimento">
                  Para se inscrever, é preciso aceitar a política de privacidade.
                </ErrorText>
              )}
              {error === "invalid" && (
                <ErrorText>Confira os campos e tente novamente.</ErrorText>
              )}
              {error === "bloqueado" && (
                <ErrorText>Muitos cadastros deste endereço. Tente de novo em uma hora.</ErrorText>
              )}

              <Button type="submit" className="w-full">
                Enviar cadastro
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
