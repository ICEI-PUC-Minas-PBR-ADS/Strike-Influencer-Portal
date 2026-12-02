import { describe, expect, it } from "vitest";
import {
  describeTargets,
  type GoalRecord,
  goalProgress,
  monthElapsedFraction,
  resolveTargets,
  vigenteEm,
} from "@/lib/goals/goals";
import { GoalFormSchema } from "@/lib/goals/schema";

const meta = (month: string, revenueTarget: number | null, contentTarget: number | null): GoalRecord => ({
  month,
  revenueTarget,
  contentTarget,
});

describe("vigência das metas por mês", () => {
  const padroes = [meta("2026-07", 1200, 2), meta("2026-10", 1500, 3)];

  it("vale a linha de maior mês que não passa do mês consultado", () => {
    expect(vigenteEm(padroes, "2026-09")?.revenueTarget).toBe(1200);
    expect(vigenteEm(padroes, "2026-10")?.revenueTarget).toBe(1500);
    expect(vigenteEm(padroes, "2027-01")?.revenueTarget).toBe(1500);
  });
  it("antes da primeira linha não há meta", () => {
    expect(vigenteEm(padroes, "2026-06")).toBeUndefined();
  });
  it("mudar a meta em outubro não reescreve setembro", () => {
    expect(resolveTargets(padroes, [], "2026-09").targets).toEqual({ revenue: 1200, content: 2 });
  });
});

describe("resolveTargets: padrão + ajuste do influenciador", () => {
  const padroes = [meta("2026-10", 1500, 3)];

  it("sem ajuste, segue o padrão", () => {
    const r = resolveTargets(padroes, [], "2026-10");
    expect(r.targets).toEqual({ revenue: 1500, content: 3 });
    expect(r.ajustada).toEqual({ revenue: false, content: false });
  });
  it("o ajuste vence só na medida preenchida; a vazia segue o padrão", () => {
    const r = resolveTargets(padroes, [meta("2026-10", 3000, null)], "2026-10");
    expect(r.targets).toEqual({ revenue: 3000, content: 3 });
    expect(r.ajustada).toEqual({ revenue: true, content: false });
  });
  it("zero no ajuste quer dizer sem meta para ele", () => {
    const r = resolveTargets(padroes, [meta("2026-10", null, 0)], "2026-10");
    expect(r.targets.content).toBe(0);
    expect(goalProgress(5, r.targets.content, 0.5).status).toBe("SEM_META");
  });
  it("ajuste novo vazio volta ao padrão a partir do mês dele", () => {
    const ajustes = [meta("2026-09", 3000, 5), meta("2026-10", null, null)];
    expect(resolveTargets(padroes, ajustes, "2026-10").targets).toEqual({ revenue: 1500, content: 3 });
    expect(resolveTargets([meta("2026-09", 1000, 1)], ajustes, "2026-09").targets).toEqual({ revenue: 3000, content: 5 });
  });
});

describe("monthElapsedFraction (fuso de Brasília)", () => {
  it("meia-noite do dia 1 em Brasília é o início do mês", () => {
    expect(monthElapsedFraction("2026-10", new Date("2026-10-01T03:00:00Z"))).toBe(0);
  });
  it("23h do último dia do mês anterior em Brasília ainda não começou o mês", () => {
    expect(monthElapsedFraction("2026-10", new Date("2026-10-01T02:00:00Z"))).toBe(0);
  });
  it("meio do mês dá metade", () => {
    // Outubro tem 31 dias: 15,5 dias depois do início.
    expect(monthElapsedFraction("2026-10", new Date("2026-10-16T15:00:00Z"))).toBeCloseTo(0.5);
  });
  it("mês encerrado dá 1", () => {
    expect(monthElapsedFraction("2026-09", new Date("2026-10-09T12:00:00Z"))).toBe(1);
  });
});

describe("goalProgress", () => {
  it("sem meta (nula ou zero)", () => {
    expect(goalProgress(100, null, 0.5)).toEqual({ target: null, actual: 100, ratio: null, status: "SEM_META" });
    expect(goalProgress(100, 0, 0.5).status).toBe("SEM_META");
  });
  it("chegou na meta: batida, mesmo com o mês em andamento", () => {
    expect(goalProgress(1500, 1500, 0.3).status).toBe("BATIDA");
    expect(goalProgress(1800, 1500, 1).ratio).toBeCloseTo(1.2);
  });
  it("mês em andamento: compara com a parte proporcional da meta", () => {
    expect(goalProgress(750, 1500, 0.5).status).toBe("NO_RITMO");
    expect(goalProgress(749, 1500, 0.5).status).toBe("ABAIXO_DO_RITMO");
  });
  it("mês encerrado sem chegar: não batida", () => {
    expect(goalProgress(1499.99, 1500, 1).status).toBe("NAO_BATIDA");
  });
});

describe("describeTargets (histórico de ações)", () => {
  it("resume as duas medidas e o mês de início", () => {
    const texto = describeTargets({ revenue: 1500, content: 3 }, "2026-10");
    expect(texto.replace(/\s/g, " ")).toBe("Vendas R$ 1.500,00 · 3 conteúdos · a partir de outubro de 2026");
  });
  it("medida vazia usa o texto informado", () => {
    expect(describeTargets({ revenue: null, content: 1 }, "2026-10", "segue a padrão")).toBe(
      "Vendas: segue a padrão · 1 conteúdo · a partir de outubro de 2026",
    );
  });
});

describe("GoalFormSchema", () => {
  it("campos vazios viram 'sem valor'", () => {
    expect(GoalFormSchema.parse({ revenueTarget: "", contentTarget: "" })).toEqual({
      revenueTarget: undefined,
      contentTarget: undefined,
    });
  });
  it("aceita centavos nas vendas e inteiros nos conteúdos", () => {
    expect(GoalFormSchema.parse({ revenueTarget: "1500.50", contentTarget: "4" })).toEqual({
      revenueTarget: 1500.5,
      contentTarget: 4,
    });
  });
  it("recusa negativo e conteúdo fracionado", () => {
    expect(GoalFormSchema.safeParse({ revenueTarget: "-1" }).success).toBe(false);
    expect(GoalFormSchema.safeParse({ contentTarget: "2.5" }).success).toBe(false);
  });
});
