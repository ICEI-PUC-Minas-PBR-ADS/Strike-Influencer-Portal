import { describe, expect, it } from "vitest";
import {
  NIVEIS,
  calcularCarga,
  frequenciaEmSemanas,
  haQuantoTempo,
  listaEmPortugues,
  montarAnilhas,
  montarLinhaDoTempo,
  nivelDaCarga,
  proximoPasso,
  quemEstaParado,
  recordeAnterior,
  resumoPorTipo,
  semanaDe,
  sugestaoParaFaltam,
  type ConteudoParaCarga,
} from "@/lib/merito/regras";
import { COLAR_X, LARGURA, PONTA_X, desenharBarra, espelhoX } from "@/lib/merito/barra";

/** Meio-dia de um dia em Brasília. */
const dia = (chave: string) => new Date(`${chave}T12:00:00-03:00`);

let sequencia = 0;
function conteudo(
  parcial: Partial<ConteudoParaCarga> & Pick<ConteudoParaCarga, "type" | "publishedAt">,
): ConteudoParaCarga {
  sequencia += 1;
  return {
    id: `c${String(sequencia).padStart(3, "0")}`,
    network: "INSTAGRAM",
    status: "REVIEWED",
    url: null,
    produto: null,
    ...parcial,
  };
}

describe("níveis da carga", () => {
  it("começam em zero e sobem em ordem", () => {
    expect(NIVEIS[0].minimo).toBe(0);
    for (let i = 1; i < NIVEIS.length; i++) expect(NIVEIS[i].minimo).toBeGreaterThan(NIVEIS[i - 1].minimo);
  });

  it("sem pontos é o primeiro nível, com o caminho até o segundo", () => {
    const n = nivelDaCarga(0);
    expect(n.atual.id).toBe(NIVEIS[0].id);
    expect(n.proximo?.id).toBe(NIVEIS[1].id);
    expect(n.faltam).toBe(NIVEIS[1].minimo);
    expect(n.progresso).toBe(0);
  });

  it("exatamente no mínimo já é o nível", () => {
    const n = nivelDaCarga(NIVEIS[1].minimo);
    expect(n.atual.id).toBe(NIVEIS[1].id);
    expect(n.progresso).toBe(0);
  });

  it("no último nível não falta nada e o progresso é cheio", () => {
    const n = nivelDaCarga(NIVEIS[NIVEIS.length - 1].minimo + 50);
    expect(n.proximo).toBeNull();
    expect(n.faltam).toBe(0);
    expect(n.progresso).toBe(1);
  });

  it("progresso é a fração do caminho entre um nível e o próximo", () => {
    const [a, b] = NIVEIS;
    const meio = a.minimo + (b.minimo - a.minimo) / 2;
    expect(nivelDaCarga(meio).progresso).toBeCloseTo(0.5);
  });
});

describe("textos", () => {
  it("lista em português", () => {
    expect(listaEmPortugues([])).toBe("");
    expect(listaEmPortugues(["a"])).toBe("a");
    expect(listaEmPortugues(["a", "b"])).toBe("a e b");
    expect(listaEmPortugues(["a", "b", "c"])).toBe("a, b e c");
  });

  it("resumo do mais pesado ao mais leve, com singular e plural", () => {
    expect(resumoPorTipo({ STORY: 3, REEL: 2, POST: 1 })).toBe("2 reels, 1 post e 3 stories");
    expect(resumoPorTipo({ STORY: 1 })).toBe("1 story");
    expect(resumoPorTipo({})).toBe("");
  });

  it("sugestão usa reels primeiro e fecha com post ou story", () => {
    expect(sugestaoParaFaltam(0)).toBe("");
    expect(sugestaoParaFaltam(1)).toBe("1 story");
    expect(sugestaoParaFaltam(2)).toBe("1 post");
    expect(sugestaoParaFaltam(3)).toBe("1 reel");
    expect(sugestaoParaFaltam(4)).toBe("1 reel e 1 story");
    expect(sugestaoParaFaltam(8)).toBe("2 reels e 1 post");
  });
});

describe("anilhas", () => {
  it("conferidas do mais pesado ao mais leve, pendentes na ponta", () => {
    const anilhas = montarAnilhas([
      conteudo({ type: "STORY", publishedAt: dia("2026-12-01") }),
      conteudo({ type: "REEL", publishedAt: dia("2026-12-03"), status: "PENDING_REVIEW" }),
      conteudo({ type: "POST", publishedAt: dia("2026-12-02") }),
      conteudo({ type: "REEL", publishedAt: dia("2026-12-04") }),
    ]);
    expect(anilhas.map((a) => `${a.type}${a.pendente ? "?" : ""}`)).toEqual(["REEL", "POST", "STORY", "REEL?"]);
    expect(anilhas[0].descricao).toContain("+3 pontos");
    expect(anilhas[3].descricao).toContain("aguardando conferência");
  });

  it("a barra é simétrica e o que não cabe vira sobra", () => {
    const muitas = montarAnilhas(
      Array.from({ length: 30 }, (_, i) =>
        conteudo({ type: "REEL", publishedAt: dia(`2026-12-${String((i % 28) + 1).padStart(2, "0")}`) }),
      ),
    );
    const desenho = desenharBarra(muitas);
    expect(desenho.direita.length).toBeGreaterThan(0);
    expect(desenho.direita.length + desenho.sobrando).toBe(30);
    for (const p of desenho.direita) {
      expect(p.x).toBeGreaterThan(COLAR_X);
      expect(p.x + p.largura).toBeLessThan(PONTA_X);
      // O espelho fica do outro lado do centro.
      expect(espelhoX(p) + p.largura).toBeLessThan(LARGURA / 2);
    }
  });

  it("barra vazia não desenha anilha", () => {
    expect(desenharBarra([])).toMatchObject({ direita: [], sobrando: 0 });
  });
});

describe("frequência em semanas", () => {
  // 01/12/2026 é uma terça-feira.
  const agora = dia("2026-12-03");

  it("semana vira na segunda-feira, no fuso de Brasília", () => {
    expect(semanaDe(dia("2026-11-30"))).toBe(semanaDe(dia("2026-12-06")));
    expect(semanaDe(dia("2026-11-29"))).toBe(semanaDe(dia("2026-11-30")) - 1);
    // 23h30 de domingo em Brasília já é segunda em UTC, mas ainda é a semana do domingo.
    expect(semanaDe(new Date("2026-11-29T23:30:00-03:00"))).toBe(semanaDe(dia("2026-11-29")));
  });

  it("conta semanas seguidas terminando na atual", () => {
    expect(frequenciaEmSemanas([dia("2026-12-01"), dia("2026-11-25"), dia("2026-11-17")], agora)).toBe(3);
  });

  it("semana atual ainda sem conteúdo não quebra a sequência", () => {
    expect(frequenciaEmSemanas([dia("2026-11-25"), dia("2026-11-17")], agora)).toBe(2);
  });

  it("buraco de uma semana zera", () => {
    expect(frequenciaEmSemanas([dia("2026-11-17")], agora)).toBe(0);
    expect(frequenciaEmSemanas([], agora)).toBe(0);
  });
});

describe("recorde", () => {
  it("melhor mês anterior; o mês atual não entra", () => {
    const pontos = new Map([
      ["2026-09", 14],
      ["2026-10", 22],
      ["2026-11", 9],
      ["2026-12", 30],
    ]);
    expect(recordeAnterior(pontos, "2026-12")).toEqual({ mes: "2026-10", pontos: 22 });
  });

  it("no empate vale o mais recente; sem pontos não há recorde", () => {
    expect(
      recordeAnterior(
        new Map([
          ["2026-09", 10],
          ["2026-10", 10],
        ]),
        "2026-12",
      ),
    ).toEqual({ mes: "2026-10", pontos: 10 });
    expect(recordeAnterior(new Map(), "2026-12")).toBeNull();
  });
});

describe("carga do mês", () => {
  it("soma só o conferido do mês e guarda o resto para recorde e frequência", () => {
    const carga = calcularCarga(
      [
        conteudo({ type: "REEL", publishedAt: dia("2026-12-01") }),
        conteudo({ type: "STORY", publishedAt: dia("2026-12-02") }),
        conteudo({ type: "POST", publishedAt: dia("2026-12-02"), status: "PENDING_REVIEW" }),
        conteudo({ type: "REEL", publishedAt: dia("2026-11-24") }),
        conteudo({ type: "REEL", publishedAt: dia("2026-11-25") }),
      ],
      dia("2026-12-03"),
    );
    expect(carga.mes).toBe("2026-12");
    expect(carga.pontos).toBe(4);
    expect(carga.conferidos).toBe(2);
    expect(carga.pendentes).toBe(1);
    expect(carga.contagem).toEqual({ REEL: 1, STORY: 1 });
    expect(carga.anilhas).toHaveLength(3);
    expect(carga.recorde).toEqual({ mes: "2026-11", pontos: 6 });
    expect(carga.frequencia).toBe(2);
    expect(carga.sugestao).toBe(sugestaoParaFaltam(carga.nivel.faltam));
  });

  it("virada do mês no fuso de Brasília", () => {
    // 30/11 às 22h em Brasília é 01/12 em UTC: ainda é novembro.
    const carga = calcularCarga(
      [conteudo({ type: "REEL", publishedAt: new Date("2026-11-30T22:00:00-03:00") })],
      dia("2026-12-01"),
    );
    expect(carga.pontos).toBe(0);
    expect(carga.recorde?.mes).toBe("2026-11");
  });
});

describe("linha do tempo", () => {
  it("agrupa conteúdo, envio e pagamento por mês, do mais recente ao mais antigo", () => {
    const meses = montarLinhaDoTempo({
      conteudos: [conteudo({ type: "REEL", publishedAt: dia("2026-11-10") })],
      envios: [
        { id: "e1", shippedAt: dia("2026-11-02"), colecao: "Drop", itens: [{ quantidade: 2, produto: "Camiseta" }] },
      ],
      pagamentos: [
        { mes: "2026-10", pagoEm: dia("2026-12-02"), valor: 120.5 },
        { mes: "2026-09", pagoEm: dia("2026-10-05"), valor: 0 },
      ],
      conteudosPorEnvio: new Map([["e1", 1]]),
    });
    expect(meses.map((m) => m.mes)).toEqual(["2026-12", "2026-11"]);
    expect(meses[1].eventos.map((e) => e.tipo)).toEqual(["conteudo", "envio"]);
    const envio = meses[1].eventos[1];
    expect(envio.tipo === "envio" && envio.pecas).toBe(2);
    expect(envio.tipo === "envio" && envio.conteudosLigados).toBe(1);
  });
});

describe("quem está parado", () => {
  const agora = dia("2026-12-20");
  it("sem conteúdo há 14 dias ou mais; quem acabou de entrar não conta", () => {
    expect(
      quemEstaParado(
        [
          { name: "Postou ontem", desde: dia("2026-01-01"), ultimoConteudo: dia("2026-12-19") },
          { name: "Parado", desde: dia("2026-01-01"), ultimoConteudo: dia("2026-12-01") },
          { name: "Nunca postou", desde: dia("2026-11-01"), ultimoConteudo: null },
          { name: "Recém-chegado", desde: dia("2026-12-15"), ultimoConteudo: null },
        ],
        agora,
      ),
    ).toEqual(["Parado", "Nunca postou"]);
  });
});

describe("próximo passo", () => {
  const base = { mes: "2026-12", pendentes: 0, recorde: null, sugestao: "" };

  it("barra vazia convida a postar", () => {
    expect(proximoPasso({ ...base, pontos: 0, nivel: nivelDaCarga(0) })).toBe(
      "Sua barra está vazia em dezembro. Um reel já coloca 3 pts nela.",
    );
  });

  it("diz quanto falta e o caminho mais curto", () => {
    const pontos = NIVEIS[1].minimo - 4;
    const nivel = nivelDaCarga(pontos);
    expect(proximoPasso({ ...base, pontos, nivel, sugestao: sugestaoParaFaltam(nivel.faltam) })).toBe(
      `Faltam 4 pts para ${NIVEIS[1].nome}. Com 1 reel e 1 story você chega lá.`,
    );
  });

  it("singular quando falta 1 ponto e lembra o que aguarda conferência", () => {
    const pontos = NIVEIS[1].minimo - 1;
    expect(proximoPasso({ ...base, pontos, pendentes: 2, nivel: nivelDaCarga(pontos), sugestao: "1 story" })).toBe(
      `Falta 1 pt para ${NIVEIS[1].nome}. Com 1 story você chega lá. 2 conteúdos estão aguardando conferência.`,
    );
  });

  it("no topo, o recorde vira o desafio", () => {
    const topo = NIVEIS[NIVEIS.length - 1].minimo;
    expect(
      proximoPasso({ ...base, pontos: topo, nivel: nivelDaCarga(topo), recorde: { mes: "2026-10", pontos: topo + 3 } }),
    ).toBe(`Você chegou ao topo da escada. Seu recorde é ${topo + 3} pts, em outubro: mais 4 pts e você passa dele.`);
    expect(
      proximoPasso({
        ...base,
        pontos: topo + 9,
        nivel: nivelDaCarga(topo + 9),
        recorde: { mes: "2026-10", pontos: topo },
      }),
    ).toBe("Você chegou ao topo da escada e este já é o seu melhor mês.");
  });
});

describe("há quanto tempo", () => {
  it("conta dias do calendário de Brasília", () => {
    const agora = new Date("2026-12-20T09:00:00-03:00");
    expect(haQuantoTempo(new Date("2026-12-20T01:00:00-03:00"), agora)).toBe("hoje");
    expect(haQuantoTempo(new Date("2026-12-19T23:30:00-03:00"), agora)).toBe("ontem");
    expect(haQuantoTempo(new Date("2026-12-08T12:00:00-03:00"), agora)).toBe("há 12 dias");
  });
});
