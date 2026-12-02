import type { ReactNode } from "react";
import Link from "next/link";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { getConquistasDoInfluenciador } from "@/lib/merito/queries";
import {
  NIVEIS,
  formatarPontos,
  nomeDoMes,
  pontosDoTipo,
  proximoPasso,
  resumoPorTipo,
  type EventoDaLinhaDoTempo,
  type MesDaLinhaDoTempo,
} from "@/lib/merito/regras";
import { CONTENT_NETWORK_LABELS, CONTENT_TYPE_LABELS } from "@/lib/content/labels";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";
import { formatBRL, formatNumberBR } from "@/lib/shared/format";
import { BarraDeCarga } from "@/components/merito/BarraDeCarga";
import { IconeDeAnilha, LegendaDasAnilhas, ProgressoDoNivel, rotuloDaBarra } from "@/components/merito/Carga";

/** Meses da linha do tempo abertos de cara; os mais antigos ficam num "Ver meses anteriores". */
const MESES_ABERTOS = 3;

const diaCurto = (data: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(data);

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

type DadosDoEnvio = Awaited<ReturnType<typeof getConquistasDoInfluenciador>>["envios"][number];

/** Marcador da linha do tempo: anilha (conteúdo), caixa (envio) ou cifrão (pagamento). */
function Marcador({ evento }: { evento: EventoDaLinhaDoTempo }) {
  const base = "absolute -left-[15px] top-0.5 flex h-7 w-7 items-center justify-center rounded-full";
  if (evento.tipo === "conteudo") {
    const pendente = evento.conteudo.status !== "REVIEWED";
    return (
      <span
        className={`${base} ${pendente ? "border-2 border-dashed border-strike-muted bg-strike-bg" : "bg-strike-yellow"}`}
      >
        <IconeDeAnilha type={evento.conteudo.type} pendente={pendente} cor="var(--strike-night)" />
      </span>
    );
  }
  if (evento.tipo === "envio") {
    return (
      <span className={`${base} bg-strike-black text-strike-bone`}>
        <svg viewBox="0 0 16 16" width={14} height={14} aria-hidden="true">
          <path
            d="M2 5.5 8 2.5l6 3v6l-6 3-6-3z M2 5.5l6 3 6-3 M8 8.5v6"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </svg>
      </span>
    );
  }
  return (
    <span
      className={`${base} border-2 border-strike-black bg-strike-white text-[10px] font-extrabold`}
      aria-hidden="true"
    >
      R$
    </span>
  );
}

function Evento({ evento, porEnvio }: { evento: EventoDaLinhaDoTempo; porEnvio: Map<string, DadosDoEnvio> }) {
  let titulo: string;
  let detalhe: string;
  let lado: ReactNode = null;
  let extra: ReactNode = null;
  let link: ReactNode = null;

  if (evento.tipo === "conteudo") {
    const { conteudo } = evento;
    titulo = `${CONTENT_TYPE_LABELS[conteudo.type]} publicado`;
    detalhe = [diaCurto(conteudo.publishedAt), CONTENT_NETWORK_LABELS[conteudo.network], conteudo.produto]
      .filter(Boolean)
      .join(" · ");
    lado =
      conteudo.status === "REVIEWED" ? (
        <span className="rounded-full bg-strike-yellow px-2 py-0.5 text-xs font-extrabold text-strike-night">{`+${formatarPontos(evento.pontos)}`}</span>
      ) : (
        <span className="chip chip-pendente">Aguardando conferência</span>
      );
    if (conteudo.url) {
      link = (
        <a
          href={conteudo.url}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-strike-black underline decoration-strike-yellow decoration-2 underline-offset-2"
        >
          Ver publicação
        </a>
      );
    }
  } else if (evento.tipo === "envio") {
    const dados = porEnvio.get(evento.envio.id);
    titulo = `Envio de ${evento.pecas} ${evento.pecas === 1 ? "peça" : "peças"}`;
    detalhe = [diaCurto(evento.data), evento.envio.colecao].filter(Boolean).join(" · ");
    extra = (
      <>
        <p className="mt-1 text-sm">
          {evento.envio.itens.map((item) => `${item.quantidade}× ${item.produto}`).join(", ")}
        </p>
        <p className="mt-1 text-xs font-semibold">
          {dados && dados.conteudos > 0
            ? `Virou ${resumoPorTipo(dados.contagem)}, +${formatarPontos(dados.pontos)} na sua carga.`
            : "Ainda sem conteúdo com estas peças. Mostre elas num reel e marque a Strike."}
        </p>
      </>
    );
  } else {
    titulo = `Comissão de ${nomeDoMes(evento.pagamento.mes, false)} paga`;
    detalhe = diaCurto(evento.data);
    lado = <span className="text-base font-extrabold">{formatBRL(evento.pagamento.valor)}</span>;
  }

  return (
    <li className="relative pb-6 pl-8 last:pb-0">
      <Marcador evento={evento} />
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="text-sm font-bold">{titulo}</p>
          <p className="text-xs text-strike-muted">
            {detalhe}
            {link && <span aria-hidden="true">{" · "}</span>}
            {link}
          </p>
        </div>
        {lado}
      </div>
      {extra}
    </li>
  );
}

function MesDaLinha({ mes, porEnvio }: { mes: MesDaLinhaDoTempo; porEnvio: Map<string, DadosDoEnvio> }) {
  return (
    <section aria-label={maiuscula(nomeDoMes(mes.mes))} className="mb-8 last:mb-0">
      <h3 className="mb-4 text-sm font-extrabold">{maiuscula(nomeDoMes(mes.mes))}</h3>
      <ol className="ml-3.5 border-l-2 border-strike-border">
        {mes.eventos.map((evento) => (
          <Evento key={evento.id} evento={evento} porEnvio={porEnvio} />
        ))}
      </ol>
    </section>
  );
}

/**
 * Conquistas do influenciador: o que cada conteúdo postado rende. No topo, a
 * carga do mês (barra de academia, uma anilha por conteúdo conferido); depois
 * o acumulado de 12 meses (pontos, peças recebidas, comissões pagas), a linha
 * do tempo com conteúdo, envio e pagamento lado a lado, e como a carga sobe.
 */
export default async function ConquistasPage() {
  const session = await verifyInfluencerSession();
  const dados = await getConquistasDoInfluenciador(session.influencerId);
  const { carga, totais, linhaDoTempo } = dados;
  const registroAberto = conteudoDoInfluenciadorAtivo();
  const porEnvio = new Map(dados.envios.map((linha) => [linha.envio.id, linha]));
  const abertos = linhaDoTempo.slice(0, MESES_ABERTOS);
  const anteriores = linhaDoTempo.slice(MESES_ABERTOS);
  const mesAtual = nomeDoMes(carga.mes, false);

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1>Suas conquistas</h1>
        <p className="mt-2 max-w-2xl text-sm text-strike-muted">
          O que o seu conteúdo já rendeu: a carga do mês, as peças que você recebeu e as comissões pagas, tudo num lugar
          só.
        </p>
      </header>

      <section className="mb-8 rounded-xl bg-strike-black p-5 text-strike-white sm:p-8" aria-labelledby="carga-do-mes">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h2 id="carga-do-mes" className="text-sm text-white/70">
              {`Carga de ${mesAtual}`}
            </h2>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-7xl font-extrabold leading-none tracking-tight text-strike-yellow sm:text-8xl">
                {carga.pontos}
              </span>
              <span className="text-xl font-bold text-strike-yellow">{carga.pontos === 1 ? "pt" : "pts"}</span>
            </p>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm sm:gap-x-10">
            <div>
              <dt className="text-white/60">Nível</dt>
              <dd className="mt-0.5 text-base font-extrabold">{carga.nivel.atual.nome}</dd>
            </div>
            <div>
              <dt className="text-white/60">Frequência</dt>
              <dd className="mt-0.5 text-base font-extrabold">
                {carga.frequencia === 0
                  ? "Sem sequência"
                  : `${carga.frequencia} ${carga.frequencia === 1 ? "semana" : "semanas seguidas"}`}
              </dd>
            </div>
            <div>
              <dt className="text-white/60">Recorde</dt>
              <dd className="mt-0.5 text-base font-extrabold">
                {carga.recorde
                  ? `${formatarPontos(carga.recorde.pontos)} em ${nomeDoMes(carga.recorde.mes, false)}`
                  : "Ainda não tem"}
              </dd>
            </div>
          </dl>
        </div>

        <BarraDeCarga
          anilhas={carga.anilhas}
          tema="noite"
          interativa
          rotulo={rotuloDaBarra(carga)}
          className="mt-6 h-auto w-full"
        />
        <LegendaDasAnilhas
          className="mt-2 justify-center text-white/70"
          cor="var(--strike-yellow)"
          mostrarVazada={carga.pendentes > 0}
        />

        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-10">
          <p className="text-base font-medium">{proximoPasso(carga)}</p>
          <ProgressoDoNivel nivel={carga.nivel} tema="noite" />
        </div>
        {carga.anilhas.some((anilha) => anilha.url) && (
          <p className="mt-4 text-xs text-white/60">Toque numa anilha para abrir a publicação.</p>
        )}
      </section>

      <section className="mb-10" aria-labelledby="ultimos-12-meses">
        <h2 id="ultimos-12-meses" className="mb-3 text-lg">
          Nos últimos 12 meses
        </h2>
        <div className="grid rounded-xl border border-strike-border bg-strike-white sm:grid-cols-3">
          <div className="p-5 sm:p-6">
            <p className="text-4xl font-extrabold leading-none tracking-tight">{formatNumberBR(totais.conteudos)}</p>
            <p className="mt-2 text-sm font-semibold">
              {totais.conteudos === 1 ? "conteúdo conferido" : "conteúdos conferidos"}
            </p>
            <p className="text-xs text-strike-muted">{`${formatarPontos(totais.pontos)} de carga somados`}</p>
          </div>
          <div className="border-t border-strike-border p-5 sm:border-l sm:border-t-0 sm:p-6">
            <p className="text-4xl font-extrabold leading-none tracking-tight">{formatNumberBR(totais.pecas)}</p>
            <p className="mt-2 text-sm font-semibold">{totais.pecas === 1 ? "peça recebida" : "peças recebidas"}</p>
            <p className="text-xs text-strike-muted">
              {totais.envios === 0
                ? "Nenhum envio ainda"
                : `em ${totais.envios} ${totais.envios === 1 ? "envio" : "envios"} da Strike`}
            </p>
          </div>
          <div className="border-t border-strike-border p-5 sm:border-l sm:border-t-0 sm:p-6">
            <p className="text-4xl font-extrabold leading-none tracking-tight">{formatBRL(totais.comissaoPaga)}</p>
            <p className="mt-2 text-sm font-semibold">em comissões pagas</p>
            <p className="text-xs text-strike-muted">
              {totais.mesesPagos === 0
                ? "Nenhum mês pago ainda"
                : `${totais.mesesPagos} ${totais.mesesPagos === 1 ? "mês pago" : "meses pagos"}`}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-labelledby="linha-do-tempo">
          <h2 id="linha-do-tempo" className="mb-1 text-lg">
            Linha do tempo
          </h2>
          <p className="mb-5 text-sm text-strike-muted">
            O que você postou ao lado do que recebeu da Strike, mês a mês.
          </p>
          {linhaDoTempo.length === 0 ? (
            <div className="rounded-xl border border-dashed border-strike-black/30 bg-strike-white p-6 text-sm">
              <p className="font-semibold">Sua linha do tempo começa no primeiro conteúdo.</p>
              <p className="mt-1 text-strike-muted">
                Poste com uma peça da Strike e marque a marca. Assim que a equipe conferir, ele aparece aqui com os
                pontos.
              </p>
            </div>
          ) : (
            <>
              {abertos.map((mes) => (
                <MesDaLinha key={mes.mes} mes={mes} porEnvio={porEnvio} />
              ))}
              {anteriores.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-bold underline decoration-strike-yellow decoration-2 underline-offset-4">
                    {`Ver ${anteriores.length} ${anteriores.length === 1 ? "mês anterior" : "meses anteriores"}`}
                  </summary>
                  <div className="mt-6">
                    {anteriores.map((mes) => (
                      <MesDaLinha key={mes.mes} mes={mes} porEnvio={porEnvio} />
                    ))}
                  </div>
                </details>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="como-sobe" className="lg:sticky lg:top-6 lg:self-start">
          <h2 id="como-sobe" className="mb-3 text-lg">
            Como a carga sobe
          </h2>
          <ol className="overflow-hidden rounded-xl border border-strike-border bg-strike-white">
            {NIVEIS.map((nivel, i) => {
              const atual = i === carga.nivel.indice;
              const alcancado = i < carga.nivel.indice;
              return (
                <li
                  key={nivel.id}
                  aria-current={atual ? "step" : undefined}
                  className={`flex gap-4 border-b border-strike-border p-4 last:border-b-0 ${atual ? "bg-strike-black text-strike-white" : ""}`}
                >
                  <span
                    className={`w-14 shrink-0 text-sm font-extrabold ${atual ? "text-strike-yellow" : alcancado ? "" : "text-strike-muted"}`}
                  >
                    {formatarPontos(nivel.minimo)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold">
                      {nivel.nome}
                      {atual && <span className="ml-2 text-xs font-semibold text-strike-yellow">você está aqui</span>}
                      {alcancado && <span className="ml-2 text-xs font-semibold text-strike-muted">feito</span>}
                    </span>
                    <span className={`block text-sm ${atual ? "text-white/75" : "text-strike-muted"}`}>
                      {nivel.frase}
                    </span>
                    {nivel.beneficio && <span className="mt-1 block text-sm font-semibold">{nivel.beneficio}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              {`Cada reel conferido vale ${formatarPontos(pontosDoTipo("REEL"))}, cada post ${formatarPontos(pontosDoTipo("POST"))} e cada story ${formatarPontos(pontosDoTipo("STORY"))}.`}
            </li>
            <li>Só entra na barra o conteúdo conferido pela equipe da Strike.</li>
            <li>A carga começa do zero no dia 1 de cada mês. O seu recorde fica guardado.</li>
          </ul>
          <div className="mt-5 rounded-xl bg-strike-bone p-4 text-sm">
            {registroAberto ? (
              <>
                <p className="font-semibold">Publicou com uma peça da Strike?</p>
                <p className="mt-1">Registre o conteúdo para a equipe conferir e ele entrar na sua barra.</p>
                <Link
                  href="/dashboard/content"
                  className="mt-3 inline-flex min-h-11 items-center rounded-md bg-strike-black px-4 font-bold text-strike-white"
                >
                  Registrar conteúdo
                </Link>
              </>
            ) : (
              <>
                <p className="font-semibold">Publicou com uma peça da Strike?</p>
                <p className="mt-1">
                  {`Mande o link para a equipe da Strike pelo WhatsApp. Depois de conferido, ele entra na sua carga de ${mesAtual}.`}
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
