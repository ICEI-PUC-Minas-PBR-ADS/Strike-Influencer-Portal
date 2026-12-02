import Link from "next/link";
import { verifyAdminSession } from "@/lib/auth/dal";
import { getPanoramaData } from "@/lib/admin/panorama";
import { saudacao } from "@/lib/admin/panoramaRegras";
import { variacao, type Variacao } from "@/lib/analytics/insights";
import { temNivel } from "@/lib/auth/adminRoles";
import { formatBRL, formatNumberBR } from "@/lib/shared/format";
import { TopBar } from "@/components/layout/TopBar";
import { AdminNav } from "@/components/layout/AdminNav";
import { KpiTile } from "@/components/admin/analytics/KpiTile";
import { Card } from "@/components/ui";
import { CumulativeLineChart } from "@/components/charts/CumulativeLineChart";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { RankBars } from "@/components/charts/RankBars";
import { StatusStackBar } from "@/components/charts/StatusStackBar";

export const dynamic = "force-dynamic";

const dataPorExtenso = (agora: Date) => {
  const texto = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Sao_Paulo",
  }).format(agora);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** Variação no painel preto: seta e texto, nunca só a cor; queda num laranja legível no preto. */
function VariacaoNoPreto({ v, referencia }: { v: Variacao; referencia: string }) {
  if (v.pct === null) {
    return <p className="text-sm text-white/70">{v.direcao === "alta" ? `Sem vendas no mesmo ponto de ${referencia}` : ""}</p>;
  }
  if (v.direcao === "estavel") {
    return <p className="text-sm text-white/70">{`Estável em relação ao mesmo ponto de ${referencia}`}</p>;
  }
  const alta = v.direcao === "alta";
  return (
    <p className="text-sm">
      <span className={`font-semibold ${alta ? "text-white" : "text-orange-400"}`}>
        <span aria-hidden="true">{alta ? "▲ " : "▼ "}</span>
        {`${alta ? "Alta" : "Queda"} de ${formatNumberBR(Math.abs(v.pct), 0)}%`}
      </span>
      <span className="text-white/70">{` sobre o mesmo ponto de ${referencia}`}</span>
    </p>
  );
}

/**
 * Panorama: a primeira tela da equipe depois do login. Responde, de relance,
 * "como está o mês" (o painel preto), "o que eu preciso resolver" (Precisa de
 * você) e "quem está puxando" (ranking e metas). Tudo do mês corrente,
 * comparado com o mesmo ponto do mês anterior. Para filtrar outros períodos,
 * as Análises completas.
 */
export default async function PanoramaPage() {
  const sessao = await verifyAdminSession();
  const agora = new Date();
  const dados = await getPanoramaData(agora);
  const podeEditar = temNivel(sessao.role, "MANAGER");
  const primeiroNome = sessao.name.split(" ")[0];
  const { totais, totaisAntes, resumoDeMetas: metas } = dados;
  const referencia = dados.nomeDoMesAnterior;
  const antes = (valor: string) => `${valor} no mesmo ponto de ${referencia}`;
  const percentualDaMeta = metas.metaSomada > 0 ? Math.round((totais.revenue / metas.metaSomada) * 100) : null;

  return (
    <>
      <TopBar label="Admin">
        <Link href="/admin/analytics" className="topbar-secundaria">
          Análises completas
        </Link>
        {podeEditar && <Link href="/admin/influencers/new">+ Novo influenciador</Link>}
        <AdminNav sessao={sessao} active="/admin/panorama" counts={dados.contadores} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{`${saudacao(agora)}, ${primeiroNome}`}</h1>
            <p className="mt-1 text-sm text-strike-muted">
              {`${dataPorExtenso(agora)}. Dia ${dados.hoje} de ${dados.diasNoMes} de ${dados.nomeDoMes}.`}
            </p>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="min-w-0 rounded-xl bg-strike-black p-5 text-strike-white sm:p-6 lg:col-span-2" aria-labelledby="vendas-do-mes">
            <h2 id="vendas-do-mes" className="text-sm font-medium text-white/70">
              {`Vendas de ${dados.nomeDoMes} até agora`}
            </h2>
            <p className="mt-1 break-words text-5xl font-extrabold leading-none tracking-tight text-strike-yellow sm:text-6xl">
              {formatBRL(totais.revenue)}
            </p>
            <div className="mt-3 space-y-1">
              <VariacaoNoPreto v={variacao(totais.revenue, totaisAntes.revenue)} referencia={referencia} />
              {percentualDaMeta !== null && (
                <p className="text-sm text-white/70">
                  <span className="font-semibold text-white">{`${percentualDaMeta}%`}</span>
                  {` da meta somada de ${formatBRL(metas.metaSomada)}`}
                </p>
              )}
            </div>
            <div className="mt-6">
              <CumulativeLineChart
                atual={dados.acumulado.atual}
                anterior={dados.acumulado.anterior}
                diasNoMes={dados.diasNoMes}
                meta={metas.metaSomada > 0 ? metas.metaSomada : null}
                nomeAtual={dados.nomeDoMes}
                nomeAnterior={dados.nomeDoMesAnterior}
                formato="brl"
                ariaLabel={`Vendas acumuladas de ${dados.nomeDoMes} comparadas com ${dados.nomeDoMesAnterior}, dia a dia`}
                altura={270}
              />
            </div>
          </section>

          <section
            className="flex min-w-0 flex-col rounded-xl border border-strike-border bg-strike-white p-5"
            aria-labelledby="precisa-de-voce"
          >
            <h2 id="precisa-de-voce" className="text-lg font-bold">
              Precisa de você
            </h2>
            {dados.acoes.length === 0 ? (
              <div className="flex flex-1 flex-col justify-center py-8">
                <p className="text-base font-semibold">Tudo em dia.</p>
                <p className="mt-1 text-sm text-strike-muted">
                  Sem inscrições, conferências, pagamentos ou alertas esperando por alguém.
                </p>
              </div>
            ) : (
              <ul className="-mx-2 mt-2 divide-y divide-strike-border">
                {dados.acoes.map((acao) => {
                  const conteudo = (
                    <>
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${acao.tom === "alerta" ? "bg-strike-danger" : "bg-chart-context"}`}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">
                          {acao.tom === "alerta" && <span className="sr-only">Atenção: </span>}
                          {acao.titulo}
                        </span>
                        <span className="block text-xs text-strike-muted">{acao.detalhe}</span>
                        {acao.nomes && <span className="mt-0.5 block text-xs">{acao.nomes.join(", ")}</span>}
                      </span>
                    </>
                  );
                  return (
                    <li key={acao.id}>
                      {acao.href ? (
                        <Link href={acao.href} className="flex gap-3 rounded-md px-2 py-3 hover:bg-strike-bg">
                          {conteudo}
                        </Link>
                      ) : (
                        <div className="flex gap-3 px-2 py-3">{conteudo}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiTile
            label="Pedidos"
            value={formatNumberBR(totais.orderCount)}
            variacao={variacao(totais.orderCount, totaisAntes.orderCount)}
            comparacao={antes(formatNumberBR(totaisAntes.orderCount))}
          />
          <KpiTile
            label="Comissão a pagar"
            value={formatBRL(totais.commission)}
            variacao={variacao(totais.commission, totaisAntes.commission)}
            comparacao={antes(formatBRL(totaisAntes.commission))}
          />
          <KpiTile
            label="Ticket médio"
            value={formatBRL(dados.ticketMedio)}
            variacao={variacao(dados.ticketMedio, dados.ticketMedioAntes)}
            comparacao={antes(formatBRL(dados.ticketMedioAntes))}
          />
          <KpiTile
            label="Influenciadores vendendo"
            value={`${dados.vendendo} de ${dados.ativos}`}
            variacao={variacao(dados.vendendo, dados.vendendoAntes)}
            comparacao={antes(String(dados.vendendoAntes))}
            hint="ativos com ao menos um pedido no mês"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-3">
          <Card className="min-w-0">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{`Quem mais vendeu em ${dados.nomeDoMes}`}</h2>
              <Link href="/admin/analytics?sort=revenue" className="text-sm font-semibold underline decoration-strike-yellow decoration-2 underline-offset-4">
                Ver todos
              </Link>
            </div>
            <RankBars
              vazio="Ninguém vendeu com o cupom neste mês ainda."
              linhas={dados.ranking.map((r) => ({
                id: r.influencerId,
                nome: r.name,
                valor: r.revenue,
                valorFormatado: formatBRL(r.revenue),
                detalhe: `${formatNumberBR(r.orderCount)} pedido${r.orderCount === 1 ? "" : "s"}`,
                href: `/admin/influencers/${r.influencerId}/edit`,
              }))}
            />
          </Card>
          <Card className="min-w-0">
            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-bold">{`Carga de conteúdo em ${dados.nomeDoMes}`}</h2>
              {podeEditar && (
                <Link href="/admin/content/new" className="text-sm font-semibold underline decoration-strike-yellow decoration-2 underline-offset-4">
                  Registrar conteúdo
                </Link>
              )}
            </div>
            <p className="mb-4 text-xs text-strike-muted">
              Pontos dos conteúdos conferidos (reel 3, post 2, story 1). É o que cada influenciador vê em Conquistas.
            </p>
            <RankBars
              vazio="Nenhum conteúdo conferido neste mês ainda. Registre o que os influenciadores postaram para a carga deles subir."
              linhas={dados.rankingDeCarga.map((r) => ({
                id: r.influencerId,
                nome: r.name,
                valor: r.pontos,
                valorFormatado: `${formatNumberBR(r.pontos)} pts`,
                detalhe: `${r.nivel}, ${formatNumberBR(r.conteudos)} conteúdo${r.conteudos === 1 ? "" : "s"}`,
                href: `/admin/influencers/${r.influencerId}/edit`,
              }))}
            />
          </Card>
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            <Card>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold">{`Metas de ${dados.nomeDoMes}`}</h2>
                <Link href="/admin/goals" className="text-sm font-semibold underline decoration-strike-yellow decoration-2 underline-offset-4">
                  Abrir metas
                </Link>
              </div>
              <StatusStackBar
                rotuloDoTodo="Metas de vendas dos influenciadores ativos"
                segmentos={[
                  { key: "batida", rotulo: "Meta batida", quantidade: metas.batida, cor: "var(--strike-yellow)" },
                  { key: "ritmo", rotulo: "No ritmo", quantidade: metas.noRitmo, cor: "var(--chart-ink)" },
                  { key: "abaixo", rotulo: "Abaixo do ritmo", quantidade: metas.abaixo, cor: "var(--strike-danger)" },
                  { key: "sem", rotulo: "Sem meta", quantidade: metas.semMeta, cor: "var(--strike-border)" },
                ]}
              />
            </Card>
            <Card className="min-w-0">
              <h2 className="mb-1 text-lg font-bold">Vendas dos últimos 6 meses</h2>
              <p className="mb-3 text-xs text-strike-muted">O mês atual em preto, ainda parcial.</p>
              <ColumnChart points={dados.tendencia} formato="brl" ariaLabel="Vendas do programa nos últimos 6 meses" altura={180} />
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
