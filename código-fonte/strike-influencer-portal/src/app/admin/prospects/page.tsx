import Link from "next/link";
import { AdminNav } from "@/components/layout/AdminNav";
import { TopBar } from "@/components/layout/TopBar";
import { ProspectStageBadge, STAGE_FAIXA } from "@/components/admin/ProspectStageBadge";
import { Pagination } from "@/components/shared/Pagination";
import { Button, Card, Input, Select, StatTile } from "@/components/ui";
import { getAdminNavCounts } from "@/lib/admin/adminCounts";
import { temNivel } from "@/lib/auth/adminRoles";
import { verifyAdminSession } from "@/lib/auth/dal";
import { CONTENT_NETWORK_LABELS, CONTENT_NETWORKS } from "@/lib/content/labels";
import {
  ORIGEM_INSCRICAO,
  PROSPECT_STAGE_LABELS,
  PROSPECT_STAGES,
  PROSPECT_TIER_LABELS,
  PROSPECT_TIER_SHORT,
  PROSPECT_TIERS,
  profileUrl,
} from "@/lib/prospects/prospects";
import { getProspectsPageData, PROSPECT_SORT_LABELS, PROSPECT_SORTS } from "@/lib/prospects/queries";
import { formatBRL, formatDateBR, formatNumberBR } from "@/lib/shared/format";
import { resolveSearch } from "@/lib/shared/pagination";

export default async function AdminProspectsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    stage?: string;
    network?: string;
    tier?: string;
    ownerId?: string;
    followUp?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const sessao = await verifyAdminSession();
  const podeEditar = temNivel(sessao.role, "MANAGER");
  const params = await searchParams;

  const [data, navCounts] = await Promise.all([
    getProspectsPageData({ ...params, q: resolveSearch(params.q), followUp: params.followUp === "1" }),
    getAdminNavCounts(),
  ]);
  const { prospects, inscricoes, pagina, owners, funil, porPorte, filtros } = data;

  const paramsDaLista = {
    q: filtros.q,
    stage: filtros.stage,
    network: filtros.network,
    tier: filtros.tier,
    ownerId: filtros.ownerId,
    followUp: filtros.followUp ? "1" : undefined,
    sort: filtros.sort === "potential" ? undefined : filtros.sort,
  };

  return (
    <>
      <TopBar label="Admin">
        {podeEditar && (
          <Link href="/admin/prospects/new" className="text-strike-yellow hover:brightness-110">
            + Novo candidato
          </Link>
        )}
        <AdminNav sessao={sessao} active="/admin/prospects" counts={navCounts} />
      </TopBar>

      <div id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-lg font-bold">Prospecção</h1>
          <p className="text-sm text-strike-muted">
            Candidatos a influenciador que a equipe está avaliando e contatando. Os números vêm do perfil público,
            preenchidos pela equipe.
          </p>
        </div>

        <section
          aria-labelledby="inscricoes-titulo"
          className="mb-6 rounded-[10px] border-2 border-strike-yellow bg-strike-white p-5"
        >
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="inscricoes-titulo" className="text-base">
              Inscrições pelo site para analisar ({inscricoes.length})
            </h2>
            <Link href="/inscricao" target="_blank" rel="noopener" className="text-xs font-semibold underline">
              Abrir a tela “Quero ser influenciador”
            </Link>
          </div>
          {inscricoes.length === 0 ? (
            <p className="text-sm text-strike-muted">
              Ninguém aguardando análise. Quem preencher a tela “Quero ser influenciador” aparece aqui e também na lista
              abaixo, na etapa {PROSPECT_STAGE_LABELS.IDENTIFIED}.
            </p>
          ) : (
            <ul className="divide-y divide-strike-border">
              {inscricoes.map((p) => {
                const link = profileUrl(p.network, p.handle);
                return (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-xs text-strike-muted">
                        {link ? (
                          <a href={link} target="_blank" rel="noreferrer" className="underline">
                            @{p.handle}
                          </a>
                        ) : (
                          <>@{p.handle}</>
                        )}
                        {p.city ? ` · ${p.city}${p.state ? `/${p.state}` : ""}` : ""}
                        {p.influencer ? ` · inscrito em ${formatDateBR(p.influencer.createdAt)}` : ""}
                      </div>
                    </div>
                    {podeEditar && p.influencer && (
                      <Link
                        href={`/admin/influencers/${p.influencer.id}/approve`}
                        className="inline-flex min-h-11 items-center justify-center rounded-md bg-strike-yellow px-4 text-sm font-bold uppercase tracking-wide text-strike-night hover:brightness-110"
                      >
                        Analisar
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <nav aria-label="Etapas do funil" className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PROSPECT_STAGES.map((stage, i) => (
            <Link
              key={stage}
              href={filtros.stage === stage ? "/admin/prospects" : `/admin/prospects?stage=${stage}`}
              aria-current={filtros.stage === stage ? "true" : undefined}
              className={`relative rounded-lg border border-t-4 px-4 py-3 hover:bg-white ${STAGE_FAIXA[stage]} ${
                filtros.stage === stage ? "border-strike-black bg-white" : "border-strike-border bg-strike-white"
              }`}
            >
              <div className="text-xs font-medium uppercase tracking-wide text-strike-muted">
                {i + 1}. {PROSPECT_STAGE_LABELS[stage]}
              </div>
              <div className="mt-1 text-4xl font-extrabold tabular-nums">{funil.porEtapa[stage]}</div>
            </Link>
          ))}
        </nav>

        <div className="mb-6 flex flex-wrap gap-4">
          <StatTile
            label="Taxa de fechamento"
            value={funil.taxaDeFechamento !== null ? `${Math.round(funil.taxaDeFechamento * 100)}%` : "—"}
            hint="fechados ÷ (fechados + descartados)"
          />
          <StatTile
            label="Contatos para hoje ou atrasados"
            value={String(navCounts.prospectFollowUpsDue)}
            hint={`${funil.abertos} candidatos em aberto`}
          />
          <StatTile
            label="Tempo médio até fechar"
            value={data.mediaDiasAteFechar !== null ? `${formatNumberBR(data.mediaDiasAteFechar)} dias` : "—"}
            hint="do cadastro até a etapa Fechado"
          />
          <StatTile
            label="Vendas dos convertidos no mês"
            value={formatBRL(data.vendasConvertidos)}
            hint={`${data.convertidos} influenciador${data.convertidos === 1 ? "" : "es"} vindo${data.convertidos === 1 ? "" : "s"} da prospecção`}
          />
        </div>

        <Card className="mb-6">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-strike-muted">
            Candidatos em aberto por porte
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                  <th className="py-2 pr-3">Porte</th>
                  <th className="py-2 pr-3 text-right">Candidatos</th>
                  <th className="py-2 pr-3 text-right">Engajamento médio</th>
                  <th className="py-2 text-right">Interações médias por post</th>
                </tr>
              </thead>
              <tbody>
                {porPorte.map((linha) => (
                  <tr key={linha.tier} className="border-b border-strike-border last:border-0">
                    <td className="py-2 pr-3">{PROSPECT_TIER_LABELS[linha.tier]}</td>
                    <td className="py-2 pr-3 text-right">{linha.abertos}</td>
                    <td className="py-2 pr-3 text-right">
                      {linha.engajamentoMedio !== null ? `${formatNumberBR(linha.engajamentoMedio, 1)}%` : "—"}
                    </td>
                    <td className="py-2 text-right">
                      {linha.interacoesMedias !== null ? formatNumberBR(linha.interacoesMedias) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <form method="GET" className="mb-4 flex flex-wrap items-center gap-2">
          <Input
            name="q"
            type="search"
            role="searchbox"
            aria-label="Buscar candidato"
            placeholder="Nome, @, nicho ou cidade"
            defaultValue={filtros.q ?? ""}
            className="!w-56"
          />
          <Select name="stage" defaultValue={filtros.stage ?? ""} className="!w-auto" aria-label="Etapa">
            <option value="">Todas as etapas</option>
            {PROSPECT_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {PROSPECT_STAGE_LABELS[stage]}
              </option>
            ))}
          </Select>
          <Select name="network" defaultValue={filtros.network ?? ""} className="!w-auto" aria-label="Rede">
            <option value="">Todas as redes</option>
            {CONTENT_NETWORKS.map((network) => (
              <option key={network} value={network}>
                {CONTENT_NETWORK_LABELS[network]}
              </option>
            ))}
          </Select>
          <Select name="tier" defaultValue={filtros.tier ?? ""} className="!w-auto" aria-label="Porte">
            <option value="">Todos os portes</option>
            {PROSPECT_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {PROSPECT_TIER_SHORT[tier]}
              </option>
            ))}
          </Select>
          <Select name="ownerId" defaultValue={filtros.ownerId ?? ""} className="!w-auto" aria-label="Responsável">
            <option value="">Todos os responsáveis</option>
            <option value="none">Sem responsável</option>
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>
                {owner.name}
              </option>
            ))}
          </Select>
          <Select name="sort" defaultValue={filtros.sort} className="!w-auto" aria-label="Ordenar por">
            {PROSPECT_SORTS.map((sort) => (
              <option key={sort} value={sort}>
                Ordenar: {PROSPECT_SORT_LABELS[sort]}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" name="followUp" value="1" defaultChecked={filtros.followUp} />
            Só contatos vencidos
          </label>
          <Button type="submit" variant="ghost" className="px-3 py-2 text-xs">
            Filtrar
          </Button>
        </form>

        <div className="overflow-x-auto rounded-lg border border-strike-border bg-strike-white">
          <table className="w-full min-w-[1100px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
                <th className="px-3 py-3">Candidato</th>
                <th className="px-3 py-3">Porte</th>
                <th className="px-3 py-3 text-right">Engajamento</th>
                <th className="px-3 py-3 text-right">Interações/post</th>
                <th className="px-3 py-3">Aderência</th>
                <th className="px-3 py-3 text-right">Potencial</th>
                <th className="px-3 py-3">Etapa</th>
                <th className="px-3 py-3">Responsável</th>
                <th className="px-3 py-3">Próximo contato</th>
                {podeEditar && <th className="px-3 py-3">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {prospects.map((p) => {
                const link = profileUrl(p.network, p.handle);
                return (
                  <tr key={p.id} className="border-b border-strike-border last:border-0 align-top">
                    <td className="px-3 py-3">
                      <div className="font-medium">
                        {p.name}
                        {p.source === ORIGEM_INSCRICAO && (
                          <span className="ml-2 rounded-full bg-strike-bone px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide">
                            Inscrição
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-strike-muted">
                        {link ? (
                          <a href={link} target="_blank" rel="noreferrer" className="underline">
                            @{p.handle}
                          </a>
                        ) : (
                          <>@{p.handle}</>
                        )}{" "}
                        · {CONTENT_NETWORK_LABELS[p.network]}
                        {p.niche ? ` · ${p.niche}` : ""}
                        {p.city ? ` · ${p.city}${p.state ? `/${p.state}` : ""}` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {p.tier ? (
                        <>
                          <div>{PROSPECT_TIER_SHORT[p.tier]}</div>
                          <div className="text-xs text-strike-muted">{`${formatNumberBR(p.followers!)} seguidores`}</div>
                        </>
                      ) : (
                        <span className="text-strike-muted">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {p.engagementRate !== null ? `${formatNumberBR(p.engagementRate, 2)}%` : "—"}
                    </td>
                    <td className="px-3 py-3 text-right">{p.interactions !== null ? formatNumberBR(p.interactions) : "—"}</td>
                    <td className="px-3 py-3 whitespace-nowrap" aria-label={p.fitScore ? `${p.fitScore} de 5` : "Sem avaliação"}>
                      {p.fitScore ? "★".repeat(p.fitScore) : <span className="text-strike-muted">—</span>}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">
                      {p.potential !== null ? formatNumberBR(p.potential) : <span className="font-normal text-strike-muted">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      <ProspectStageBadge stage={p.stage} />
                      <div className="mt-1 text-xs text-strike-muted">
                        há {p.diasNaEtapa} dia{p.diasNaEtapa === 1 ? "" : "s"}
                      </div>
                      {p.influencer &&
                        (p.influencer.status === "PENDING" ? (
                          podeEditar ? (
                            <Link
                              href={`/admin/influencers/${p.influencer.id}/approve`}
                              className="mt-1 block text-xs font-semibold underline"
                            >
                              Inscrição: analisar
                            </Link>
                          ) : (
                            <span className="mt-1 block text-xs">Inscrição aguardando análise</span>
                          )
                        ) : (
                          <Link
                            href={`/admin/influencers/${p.influencer.id}/edit`}
                            className="mt-1 block text-xs underline"
                          >
                            Influenciador: {p.influencer.name}
                          </Link>
                        ))}
                    </td>
                    <td className="px-3 py-3">{p.owner?.name ?? <span className="text-strike-muted">—</span>}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {p.nextContactAt ? (
                        <span className={p.followUpDue ? "font-semibold text-strike-danger" : undefined}>
                          {formatDateBR(p.nextContactAt)}
                          {p.followUpDue && <span className="block text-xs">vencido ou hoje</span>}
                        </span>
                      ) : (
                        <span className="text-strike-muted">—</span>
                      )}
                    </td>
                    {podeEditar && (
                      <td className="px-3 py-3">
                        <Link
                          href={`/admin/prospects/${p.id}`}
                          className="whitespace-nowrap rounded-md border border-strike-border px-2 py-1 text-xs font-semibold hover:bg-white"
                        >
                          Editar
                        </Link>
                      </td>
                    )}
                  </tr>
                );
              })}
              {prospects.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-3 py-8 text-center text-strike-muted">
                    {funil.total === 0
                      ? "Nenhum candidato cadastrado ainda."
                      : "Nenhum candidato com esses filtros."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagina={pagina} basePath="/admin/prospects" params={paramsDaLista} />
        <p className="mt-3 text-xs text-strike-muted">
          Interações por post = seguidores × engajamento. Potencial (0 a 100) compara os candidatos em aberto entre si:
          engajamento 35%, interações por post 35% e aderência à marca 30%; medida em branco não zera, o peso vai para
          as outras.
        </p>
      </div>
    </>
  );
}
