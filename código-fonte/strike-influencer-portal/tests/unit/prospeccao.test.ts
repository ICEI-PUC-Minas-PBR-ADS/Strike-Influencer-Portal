import { describe, expect, it } from "vitest";
import {
  estimatedInteractions,
  funnelSummary,
  HANDLE_PATTERN,
  isFollowUpDue,
  normalizeHandle,
  POTENTIAL_WEIGHT_ENGAGEMENT,
  POTENTIAL_WEIGHT_FIT,
  POTENTIAL_WEIGHT_INTERACTIONS,
  profileUrl,
  tierFor,
  withPotential,
} from "@/lib/prospects/prospects";
import { ProspectFormSchema } from "@/lib/prospects/schema";

describe("normalizeHandle", () => {
  it("tira @, espaços e maiúsculas", () => {
    expect(normalizeHandle("  @Luiza.Streetwear ")).toBe("luiza.streetwear");
  });
  it("aceita o link do perfil do Instagram e do TikTok", () => {
    expect(normalizeHandle("https://www.instagram.com/luiza.sw/?hl=pt")).toBe("luiza.sw");
    expect(normalizeHandle("instagram.com/luiza.sw/")).toBe("luiza.sw");
    expect(normalizeHandle("https://www.tiktok.com/@Rafa_Skate")).toBe("rafa_skate");
  });
  it("o formato aceito barra espaço e caracteres estranhos", () => {
    expect(HANDLE_PATTERN.test("rafa_skate.01")).toBe(true);
    expect(HANDLE_PATTERN.test("rafa skate")).toBe(false);
    expect(HANDLE_PATTERN.test("<script>")).toBe(false);
    expect(HANDLE_PATTERN.test("")).toBe(false);
  });
});

describe("profileUrl", () => {
  it("monta o link de Instagram e TikTok; outra rede fica sem link", () => {
    expect(profileUrl("INSTAGRAM", "luiza")).toBe("https://www.instagram.com/luiza/");
    expect(profileUrl("TIKTOK", "rafa")).toBe("https://www.tiktok.com/@rafa");
    expect(profileUrl("OTHER", "x")).toBeNull();
  });
});

describe("porte e interações estimadas", () => {
  it("faixas de seguidores, com a borda indo para o porte de cima", () => {
    expect(tierFor(null)).toBeNull();
    expect(tierFor(9_999)).toBe("NANO");
    expect(tierFor(10_000)).toBe("MICRO");
    expect(tierFor(99_999)).toBe("MICRO");
    expect(tierFor(100_000)).toBe("MEDIO");
    expect(tierFor(500_000)).toBe("MACRO");
    expect(tierFor(1_000_000)).toBe("MEGA");
  });
  it("interações por post = seguidores × engajamento", () => {
    expect(estimatedInteractions(40_000, 3.5)).toBe(1400);
    expect(estimatedInteractions(40_000, null)).toBeNull();
    expect(estimatedInteractions(null, 3.5)).toBeNull();
  });
});

describe("withPotential", () => {
  const c = (engagementRate: number | null, followers: number | null, fitScore: number | null) => ({
    engagementRate,
    followers,
    fitScore,
  });

  it("os pesos somam 100%", () => {
    expect(POTENTIAL_WEIGHT_ENGAGEMENT + POTENTIAL_WEIGHT_INTERACTIONS + POTENTIAL_WEIGHT_FIT).toBeCloseTo(1);
  });
  it("um candidato só não tem com quem comparar", () => {
    expect(withPotential([c(5, 10_000, 5)])[0].potential).toBeNull();
  });
  it("o melhor em tudo tira 100 e o pior 0", () => {
    const [melhor, pior] = withPotential([c(6, 100_000, 5), c(1, 5_000, 1)]);
    expect(melhor.potential).toBeCloseTo(100);
    expect(pior.potential).toBeCloseTo(0);
  });
  it("sem nota de aderência, o peso vai para engajamento e interações (não zera)", () => {
    const [a] = withPotential([c(6, 100_000, null), c(1, 5_000, null)]);
    expect(a.potential).toBeCloseTo(100);
  });
  it("sem nenhuma medida, potencial nulo", () => {
    expect(withPotential([c(null, null, null), c(null, null, null)])[0].potential).toBeNull();
  });
});

describe("funnelSummary", () => {
  it("conta por etapa, em aberto, e a taxa de fechamento entre quem teve desfecho", () => {
    const f = funnelSummary({ IDENTIFIED: 4, CONTACTED: 2, NEGOTIATING: 1, CLOSED: 3, DISCARDED: 1 });
    expect(f.total).toBe(11);
    expect(f.abertos).toBe(7);
    expect(f.taxaDeFechamento).toBeCloseTo(0.75);
  });
  it("sem desfecho, taxa nula (não zero)", () => {
    expect(funnelSummary({ IDENTIFIED: 2 }).taxaDeFechamento).toBeNull();
    expect(funnelSummary({}).porEtapa.CLOSED).toBe(0);
  });
});

describe("isFollowUpDue (dia de Brasília)", () => {
  const agora = new Date("2026-10-09T10:00:00-03:00");
  it("contato marcado para hoje vence a qualquer hora do dia", () => {
    expect(isFollowUpDue({ stage: "CONTACTED", nextContactAt: new Date("2026-10-09T12:00:00-03:00") }, agora)).toBe(true);
  });
  it("atrasado vence; amanhã ainda não", () => {
    expect(isFollowUpDue({ stage: "IDENTIFIED", nextContactAt: new Date("2026-10-01T12:00:00-03:00") }, agora)).toBe(true);
    expect(isFollowUpDue({ stage: "IDENTIFIED", nextContactAt: new Date("2026-10-10T00:00:00-03:00") }, agora)).toBe(false);
  });
  it("fechado ou descartado não cobra contato", () => {
    expect(isFollowUpDue({ stage: "CLOSED", nextContactAt: new Date("2026-10-01T12:00:00-03:00") }, agora)).toBe(false);
    expect(isFollowUpDue({ stage: "DISCARDED", nextContactAt: new Date("2026-10-01T12:00:00-03:00") }, agora)).toBe(false);
  });
});

describe("ProspectFormSchema", () => {
  const base = { name: "Luiza Prado", handle: "@Luiza.SW", network: "INSTAGRAM", stage: "IDENTIFIED" };

  it("normaliza o @ e deixa os opcionais vazios como nulos", () => {
    const r = ProspectFormSchema.parse({ ...base, followers: "", engagementRate: "", fitScore: "", email: "" });
    expect(r.handle).toBe("luiza.sw");
    expect(r.followers).toBeUndefined();
    expect(r.email).toBeUndefined();
  });
  it("aceita milhar com ponto e decimal com vírgula", () => {
    const r = ProspectFormSchema.parse({ ...base, followers: "12.500", engagementRate: "3,5" });
    expect(r.followers).toBe(12500);
    expect(r.engagementRate).toBe(3.5);
  });
  it("recusa engajamento acima de 100, nota fora de 1 a 5, UF inexistente e data inválida", () => {
    expect(ProspectFormSchema.safeParse({ ...base, engagementRate: "120" }).success).toBe(false);
    expect(ProspectFormSchema.safeParse({ ...base, fitScore: "6" }).success).toBe(false);
    expect(ProspectFormSchema.safeParse({ ...base, state: "XX" }).success).toBe(false);
    expect(ProspectFormSchema.safeParse({ ...base, nextContactAt: "2026-02-30" }).success).toBe(false);
  });
  it("recusa perfil com espaço e e-mail inválido", () => {
    expect(ProspectFormSchema.safeParse({ ...base, handle: "luiza prado" }).success).toBe(false);
    expect(ProspectFormSchema.safeParse({ ...base, email: "nao-e-email" }).success).toBe(false);
  });
  it("e-mail fica normalizado", () => {
    expect(ProspectFormSchema.parse({ ...base, email: " Luiza@Agencia.COM " }).email).toBe("luiza@agencia.com");
  });
});
