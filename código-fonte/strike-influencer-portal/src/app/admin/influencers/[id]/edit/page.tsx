import Link from "next/link";
import { notFound } from "next/navigation";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getInfluencerWithCoupon } from "@/lib/influencers/queries";
import { BRAZIL_STATES, SHIRT_SIZES } from "@/lib/shared/brazilStates";
import { listAssignableCoupons } from "@/lib/checkout/coupons";
import { ehCupomDaBestfy } from "@/lib/checkout/cupomBestfy";
import { getCurrentMonthKeyBrazil } from "@/lib/dates/dateRanges";
import { formatMonthKeyPt } from "@/lib/goals/goals";
import { formatarTaxa } from "@/lib/influencers/commission";
import { getComissaoDoInfluenciador } from "@/lib/influencers/commissionRates";
import { TopBar } from "@/components/layout/TopBar";
import { GerarLinkDeAcesso } from "@/components/admin/GerarLinkDeAcesso";
import { Button, Card, ErrorText, Input, Label, Select } from "@/components/ui";
import { BarraDeCarga } from "@/components/merito/BarraDeCarga";
import { ProgressoDoNivel, rotuloDaBarra } from "@/components/merito/Carga";
import { getCargaDoInfluenciador, getResumoParaEquipe } from "@/lib/merito/queries";
import { formatarPontos, haQuantoTempo, nomeDoMes, resumoPorTipo } from "@/lib/merito/regras";
import { formatDateBR } from "@/lib/shared/format";

const STATUS: Record<string, { rotulo: string; classe: string }> = {
  ACTIVE: { rotulo: "Ativo", classe: "chip chip-ok" },
  INACTIVE: { rotulo: "Inativo", classe: "chip chip-neutro" },
  PENDING: { rotulo: "Aguardando aprovação", classe: "chip chip-pendente" },
};

const LINK_DE_ATALHO =
  "flex min-h-11 items-center justify-between gap-3 rounded-md px-3 py-2 text-sm font-semibold hover:bg-strike-bg";

export default async function EditInfluencerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await verifyAdminSession("MANAGER");
  const { id } = await params;
  const { error } = await searchParams;

  // A Yampi outage shouldn't take down the whole form — address and shirt size
  // are the everyday edits here, so fall back to a read-only coupon display.
  const mesAtual = getCurrentMonthKeyBrazil();
  const [influencer, promocodes, comissao, carga, resumo] = await Promise.all([
    getInfluencerWithCoupon(id),
    listAssignableCoupons(id).catch(() => null),
    getComissaoDoInfluenciador(id, mesAtual),
    getCargaDoInfluenciador(id),
    getResumoParaEquipe(id),
  ]);
  if (!influencer) notFound();
  const primeiroNome = influencer.name.split(" ")[0];
  const status = STATUS[influencer.status] ?? STATUS.ACTIVE;
  const resumoDoMes = resumoPorTipo(carga.contagem);

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin" className="topbar-secundaria">
          ← Voltar
        </Link>
        {influencer.status !== "PENDING" && (
          <Link href={`/admin/content/new?influencerId=${influencer.id}`}>+ Registrar conteúdo</Link>
        )}
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <header className="mb-6">
          <h1>{influencer.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-strike-muted">
            <span className={status.classe}>{status.rotulo}</span>
            <span>
              Cupom <span className="font-semibold text-strike-black">{influencer.coupon?.code ?? "ainda sem cupom"}</span>
            </span>
            <span>{influencer.email}</span>
          </p>
        </header>

        <div className="mb-8 grid gap-4 lg:grid-cols-3">
          <Card className="min-w-0 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-sm text-strike-muted">{`Carga de ${nomeDoMes(carga.mes, false)}`}</h2>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-5xl font-extrabold leading-none tracking-tight">{carga.pontos}</span>
                  <span className="font-bold">{carga.pontos === 1 ? "pt" : "pts"}</span>
                  <span className="ml-1 rounded-full bg-strike-black px-2.5 py-0.5 text-xs font-bold text-strike-yellow">
                    {carga.nivel.atual.nome}
                  </span>
                </p>
                <p className="mt-2 text-sm text-strike-muted">{resumoDoMes || "Nenhum conteúdo conferido neste mês."}</p>
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div>
                  <dt className="text-strike-muted">Último conteúdo</dt>
                  <dd className="font-semibold">
                    {resumo.ultimoConteudo
                      ? `${formatDateBR(resumo.ultimoConteudo)} (${haQuantoTempo(resumo.ultimoConteudo)})`
                      : "Nenhum ainda"}
                  </dd>
                </div>
                <div>
                  <dt className="text-strike-muted">Frequência</dt>
                  <dd className="font-semibold">
                    {carga.frequencia === 0
                      ? "Sem sequência"
                      : `${carga.frequencia} ${carga.frequencia === 1 ? "semana" : "semanas seguidas"}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-strike-muted">Recorde</dt>
                  <dd className="font-semibold">
                    {carga.recorde
                      ? `${formatarPontos(carga.recorde.pontos)} em ${nomeDoMes(carga.recorde.mes, false)}`
                      : "Ainda não tem"}
                  </dd>
                </div>
                <div>
                  <dt className="text-strike-muted">Último envio</dt>
                  <dd className="font-semibold">
                    {resumo.ultimoEnvio ? `${formatDateBR(resumo.ultimoEnvio)} (${haQuantoTempo(resumo.ultimoEnvio)})` : "Nenhum ainda"}
                  </dd>
                </div>
              </dl>
            </div>
            <BarraDeCarga anilhas={carga.anilhas} tema="claro" rotulo={rotuloDaBarra(carga)} className="mt-4 h-auto w-full max-w-xl" />
            <div className="mt-4 max-w-xl">
              <ProgressoDoNivel nivel={carga.nivel} tema="claro" />
            </div>
            <p className="mt-3 text-xs text-strike-muted">
              É a mesma barra que {primeiroNome} vê em Conquistas, no painel dele. Só conteúdo conferido entra.
            </p>
          </Card>

          <Card className="min-w-0">
            <h2 className="mb-2 text-base">Atalhos</h2>
            <ul className="-mx-3">
              {influencer.status !== "PENDING" && (
                <li>
                  <Link href={`/admin/content/new?influencerId=${influencer.id}`} className={LINK_DE_ATALHO}>
                    Registrar conteúdo de {primeiroNome}
                  </Link>
                </li>
              )}
              {resumo.pendentes > 0 && (
                <li>
                  <Link href={`/admin/content?status=pending&influencerId=${influencer.id}`} className={LINK_DE_ATALHO}>
                    Conferir conteúdos
                    <span className="chip chip-pendente">{resumo.pendentes}</span>
                  </Link>
                </li>
              )}
              <li>
                <Link href={`/admin/shipments/new?influencerId=${influencer.id}`} className={LINK_DE_ATALHO}>
                  Registrar envio de produtos
                </Link>
              </li>
              <li>
                <Link href={`/admin/shipments?period=year&influencerId=${influencer.id}`} className={LINK_DE_ATALHO}>
                  Ver envios do ano
                </Link>
              </li>
              <li>
                <Link href={`/admin/content?status=all&influencerId=${influencer.id}`} className={LINK_DE_ATALHO}>
                  Ver conteúdos
                </Link>
              </li>
              {influencer.status === "ACTIVE" && (
                <li>
                  <Link href={`/admin/goals/${influencer.id}`} className={LINK_DE_ATALHO}>
                    Ajustar meta do mês
                  </Link>
                </li>
              )}
            </ul>
          </Card>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="mb-4 text-base">Dados e endereço</h2>
            <form method="POST" action={`/api/admin/influencers/${influencer.id}/update`}>
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required defaultValue={influencer.name} className="mb-4" />

              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                defaultValue={influencer.email}
                className="mb-4"
              />

              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                name="phone"
                defaultValue={influencer.phone ?? ""}
                placeholder="(11) 91234-5678"
                className="mb-4"
              />

              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                name="cpf"
                defaultValue={influencer.cpf ?? ""}
                placeholder="000.000.000-00"
                className="mb-4"
              />

              <Label htmlFor="shirtSize">Tamanho de camiseta</Label>
              <Select id="shirtSize" name="shirtSize" defaultValue={influencer.shirtSize ?? ""} className="mb-4">
                <option value="">Selecione…</option>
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
                defaultValue={influencer.addressStreet ?? ""}
                placeholder="Rua / Avenida"
                className="mb-2"
              />
              <div className="mb-2 flex gap-2">
                <Input
                  name="addressNumber"
                  defaultValue={influencer.addressNumber ?? ""}
                  placeholder="Número"
                  className="!w-24"
                />
                <Input
                  name="addressComplement"
                  defaultValue={influencer.addressComplement ?? ""}
                  placeholder="Complemento (apto, bloco, etc.)"
                  className="flex-1"
                />
              </div>
              <Label htmlFor="addressNeighborhood">Bairro</Label>
              <Input
                id="addressNeighborhood"
                name="addressNeighborhood"
                defaultValue={influencer.addressNeighborhood ?? ""}
                className="mb-4"
              />
              <div className="mb-4 flex gap-2">
                <Input
                  name="addressCity"
                  defaultValue={influencer.addressCity ?? ""}
                  placeholder="Cidade"
                  className="flex-1"
                />
                <Select name="addressState" defaultValue={influencer.addressState ?? ""} className="!w-28">
                  <option value="">UF</option>
                  {BRAZIL_STATES.map(([uf]) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </Select>
              </div>
              <Label htmlFor="addressZip">CEP</Label>
              <Input
                id="addressZip"
                name="addressZip"
                defaultValue={influencer.addressZip ?? ""}
                placeholder="00000-000"
                className="mb-4"
              />

              <Label htmlFor="yampiPromoId">Cupom ativo</Label>
              {promocodes ? (
                <>
                  <Select
                    id="yampiPromoId"
                    name="yampiPromoId"
                    defaultValue={influencer.coupon?.yampiPromoId ?? ""}
                    className="mb-1"
                  >
                    {!influencer.coupon && <option value="">Nenhum — atribuir depois</option>}
                    {/* Cupom da Bestfy (ou de demonstração) não está na lista da Yampi: entra como
                        opção para continuar selecionado, senão salvar o formulário trocaria o cupom. */}
                    {influencer.coupon && !promocodes.some((p) => p.id === influencer.coupon!.yampiPromoId) && (
                      <option value={influencer.coupon.yampiPromoId}>
                        {influencer.coupon.code}
                        {ehCupomDaBestfy(influencer.coupon.yampiPromoId) ? " (Bestfy)" : ""}
                      </option>
                    )}
                    {promocodes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} ({p.discountType} {p.discountValue})
                      </option>
                    ))}
                  </Select>
                  <p className="mb-4 text-xs text-strike-muted">
                    Só aparecem cupons que existem na Yampi e não estão vinculados a outro
                    influenciador. Para usar um código novo, crie-o na Yampi primeiro. As vendas já
                    registradas continuam contando para este influenciador depois da troca.
                  </p>
                </>
              ) : (
                <p className="mb-4 text-sm text-strike-muted">
                  {influencer.coupon ? (
                    <>
                      Atual: <span className="font-semibold">{influencer.coupon.code}</span>. Não foi
                      possível consultar a Yampi agora — recarregue para trocar o cupom.
                    </>
                  ) : (
                    "Não foi possível consultar a Yampi agora — recarregue para atribuir um cupom."
                  )}
                </p>
              )}

              <Label htmlFor="desiredCouponCode">Cupom desejado na inscrição</Label>
              <Input
                id="desiredCouponCode"
                name="desiredCouponCode"
                defaultValue={influencer.desiredCouponCode ?? ""}
                placeholder="ex: MARIA10"
                className="mb-1"
              />
              <p className="mb-4 text-xs text-strike-muted">
                Só um registro do que a pessoa pediu ao se inscrever — não altera o cupom ativo.
              </p>

              {error && error !== "taxa_invalida" && (
                <ErrorText>
                  {error === "email_taken"
                    ? "Já existe um influenciador com esse email."
                    : error === "coupon_taken"
                      ? "Esse cupom acabou de ser vinculado a outro influenciador. Escolha outro."
                      : "Algo deu errado. Confira os campos e tente novamente."}
                </ErrorText>
              )}

              <Button type="submit" className="w-full">
                Salvar
              </Button>
            </form>
          </Card>

          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="mb-2 text-base">Comissão</h2>
              <p className="mb-4 text-sm text-strike-muted">
                Taxa atual:{" "}
                <span className="font-semibold text-strike-black">{formatarTaxa(comissao.taxaAtual)}</span>
                {comissao.desde ? ` desde ${formatMonthKeyPt(comissao.desde)}` : " (padrão)"} sobre o valor
                dos produtos vendidos com o cupom. Frete não entra na conta.
              </p>
              <form method="POST" action={`/api/admin/influencers/${influencer.id}/commission-rate`}>
                <Label htmlFor="taxa">Nova taxa (%)</Label>
                <Input
                  id="taxa"
                  name="taxa"
                  inputMode="decimal"
                  required
                  maxLength={10}
                  defaultValue={(comissao.taxaAtual / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                  placeholder="5"
                  className="mb-1"
                  aria-describedby="taxa-ajuda"
                />
                <p id="taxa-ajuda" className="mb-4 text-xs text-strike-muted">
                  Vale a partir de {formatMonthKeyPt(mesAtual)}. Os meses anteriores continuam com a taxa que
                  tinham, então comissões já pagas não mudam.
                </p>
                {error === "taxa_invalida" && (
                  <ErrorText>Informe um percentual de 0 a 100, com até duas casas (ex.: 7,5).</ErrorText>
                )}
                <Button type="submit" className="w-full">
                  Salvar comissão
                </Button>
              </form>
              {comissao.historico.length > 0 && (
                <div className="mt-4 border-t border-strike-border pt-3">
                  <p className="mb-1 text-xs font-bold uppercase tracking-[0.1em] text-strike-muted">Histórico</p>
                  <ul className="text-sm">
                    {comissao.historico.map((linha) => (
                      <li key={linha.month} className="flex justify-between py-0.5">
                        <span className="first-letter:uppercase">{formatMonthKeyPt(linha.month)}</span>
                        <span className="font-semibold">{formatarTaxa(linha.rateBasisPoints)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card>
              <h2 className="mb-2 text-base">Acesso ao painel</h2>
              {influencer.status === "ACTIVE" ? (
                <GerarLinkDeAcesso influencerId={influencer.id} nome={influencer.name} />
              ) : (
                <p className="text-sm text-strike-muted">Ative o influenciador para gerar um link de acesso.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
