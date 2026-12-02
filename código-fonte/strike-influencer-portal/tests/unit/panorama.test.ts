import { describe, expect, it } from "vitest";
import { acumuladoPorDia, diasNoMes, montarAcoes, resumirMetas, saudacao } from "@/lib/admin/panoramaRegras";
import { goalProgress } from "@/lib/goals/goals";

describe("panorama: acumulado do mês", () => {
  it("dias no mês, inclusive fevereiro bissexto", () => {
    expect(diasNoMes("2026-10")).toBe(31);
    expect(diasNoMes("2026-09")).toBe(30);
    expect(diasNoMes("2028-02")).toBe(29);
    expect(diasNoMes("2026-02")).toBe(28);
  });

  it("soma dia a dia até o dia pedido e ignora outros meses", () => {
    const vendas = [
      { dia: "2026-10-01", valor: 100 },
      { dia: "2026-10-01", valor: 50.1 },
      { dia: "2026-10-03", valor: 0.2 },
      { dia: "2026-10-05", valor: 999 }, // depois do dia pedido
      { dia: "2026-09-30", valor: 70 }, // outro mês
    ];
    expect(acumuladoPorDia(vendas, "2026-10", 4)).toEqual([150.1, 150.1, 150.3, 150.3]);
  });

  it("sem vendas ou com dia zero", () => {
    expect(acumuladoPorDia([], "2026-10", 3)).toEqual([0, 0, 0]);
    expect(acumuladoPorDia([{ dia: "2026-10-01", valor: 5 }], "2026-10", 0)).toEqual([]);
  });
});

describe("panorama: saudação pela hora de Brasília", () => {
  it("manhã, tarde e noite", () => {
    expect(saudacao(new Date("2026-10-17T11:00:00-03:00"))).toBe("Bom dia");
    expect(saudacao(new Date("2026-10-17T12:00:00-03:00"))).toBe("Boa tarde");
    expect(saudacao(new Date("2026-10-17T18:30:00-03:00"))).toBe("Boa noite");
    expect(saudacao(new Date("2026-10-18T01:00:00-03:00"))).toBe("Boa noite");
  });
});

describe("panorama: resumo das metas", () => {
  it("conta cada situação e soma as metas definidas", () => {
    const linhas = [
      { name: "Ana", revenue: goalProgress(1600, 1500, 0.5) }, // batida
      { name: "Bia", revenue: goalProgress(800, 1500, 0.5) }, // no ritmo
      { name: "Caio", revenue: goalProgress(100, 1000, 0.5) }, // abaixo
      { name: "Duda", revenue: goalProgress(300, null, 0.5) }, // sem meta
    ];
    const resumo = resumirMetas(linhas);
    expect(resumo).toEqual({ batida: 1, noRitmo: 1, abaixo: 1, semMeta: 1, metaSomada: 4000, nomesAbaixo: ["Caio"] });
  });
});

describe("panorama: precisa de você", () => {
  const base = {
    inscricoesPendentes: 0,
    conteudosPendentes: 0,
    contatosVencidos: 0,
    comissoesSemPagamento: { quantidade: 0, mesRotulo: "setembro", mesKey: "2026-09" },
    resumoDeMetas: { abaixo: 0, nomesAbaixo: [] },
    pontos: [],
  };

  it("tudo em dia = lista vazia", () => {
    expect(montarAcoes(base)).toEqual([]);
  });

  it("dinheiro primeiro, rotina depois, com plural certo e links", () => {
    const acoes = montarAcoes({
      ...base,
      inscricoesPendentes: 1,
      conteudosPendentes: 3,
      contatosVencidos: 2,
      comissoesSemPagamento: { quantidade: 2, mesRotulo: "setembro", mesKey: "2026-09" },
      resumoDeMetas: { abaixo: 6, nomesAbaixo: ["A", "B", "C", "D", "E", "F"] },
      pontos: [
        { id: "concentracao", tom: "info", titulo: "fora", detalhe: "" },
        { id: "estornos", tom: "alerta", titulo: "1 pedido estornado no período", detalhe: "x", href: "/admin" },
        { id: "conteudos", tom: "info", titulo: "duplicado", detalhe: "" },
      ],
    });
    expect(acoes.map((a) => a.id)).toEqual(["comissoes", "estornos", "metas", "inscricoes", "conteudos", "contatos"]);
    expect(acoes[0]).toMatchObject({
      tom: "alerta",
      titulo: "2 comissões de setembro sem pagamento",
      href: "/admin?month=2026-09",
    });
    expect(acoes[2].nomes).toEqual(["A", "B", "C", "D", "e mais 2"]);
    expect(acoes[3]).toMatchObject({ tom: "rotina", titulo: "1 inscrição para aprovar", href: "/admin/influencers/pending" });
    expect(acoes[5].href).toBe("/admin/prospects?followUp=1");
  });

  it("quem está sem conteúdo entra como rotina, antes dos contatos", () => {
    const acoes = montarAcoes({
      ...base,
      contatosVencidos: 1,
      semConteudo: { nomes: ["Ana", "Bruno"], dias: 14 },
    });
    expect(acoes.map((a) => a.id)).toEqual(["sem-conteudo", "contatos"]);
    expect(acoes[0]).toMatchObject({
      tom: "rotina",
      titulo: "2 influenciadores sem conteúdo há 14 dias ou mais",
      nomes: ["Ana", "Bruno"],
    });
    expect(montarAcoes({ ...base, semConteudo: { nomes: [], dias: 14 } })).toEqual([]);
  });
});
