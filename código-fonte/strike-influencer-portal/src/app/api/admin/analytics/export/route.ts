import { NextRequest, NextResponse } from "next/server";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { getInfluencerFullMetricsForPeriod } from "@/lib/analytics/analytics";
import { numeroCsv, textoCsv } from "@/lib/analytics/insights";
import { getPeriodRangeBrazil, resolvePeriodParamsBrazil } from "@/lib/dates/dateRanges";

const CABECALHO = [
  "Influenciador",
  "Cupom",
  "Status",
  "Pedidos",
  "Vendas (R$)",
  "Ticket médio (R$)",
  "Comissão (R$)",
  "Investimento em envios (R$)",
  "ROI (x)",
  "Cliques",
  "Conversão (%)",
  "Conteúdos conferidos",
  "Pontos de conteúdo",
  "Pontuação (0 a 100)",
];

/**
 * Tabela "Todos os influenciadores" das Análises em CSV, para abrir no Excel
 * ou no Google Planilhas: ponto e vírgula como separador, vírgula decimal e
 * BOM UTF-8 para os acentos. Mesmo período e mesmas contas da tela. Leitura
 * também pode exportar: é só consulta.
 */
export async function GET(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request, "VIEWER");
  if (acesso.resposta) return acesso.resposta;

  const { searchParams } = new URL(request.url);
  const { period, periodKey } = resolvePeriodParamsBrazil(
    searchParams.get("period") ?? undefined,
    searchParams.get("periodKey") ?? undefined,
  );
  const { start, end } = getPeriodRangeBrazil(period, periodKey);
  const rows = await getInfluencerFullMetricsForPeriod(start, end);
  const ordenadas = [...rows].sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "pt-BR"));

  const linhas = ordenadas.map((r) =>
    [
      textoCsv(r.name),
      textoCsv(r.couponCode),
      r.status === "ACTIVE" ? "Ativo" : "Inativo",
      String(r.orderCount),
      numeroCsv(r.revenue),
      numeroCsv(r.averageOrderValue),
      numeroCsv(r.commission),
      numeroCsv(r.investment),
      numeroCsv(r.roi?.ratio ?? null),
      String(r.clicks),
      numeroCsv(r.conversionRate === null ? null : r.conversionRate * 100, 1),
      String(r.contentCount),
      String(r.contentPoints),
      numeroCsv(r.score, 0),
    ].join(";"),
  );
  const csv = "﻿" + [CABECALHO.join(";"), ...linhas].join("\r\n") + "\r\n";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="analises-${period}-${periodKey}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
