import { describe, expect, it } from "vitest";
import { CONTENT_TYPE_POINTS, contentProduction } from "@/lib/analytics/contentPoints";
import { CONTENT_TYPES } from "@/lib/content/labels";
import { describeContentPost } from "@/lib/content/describe";

describe("pontos de conteúdo conferido", () => {
  it("reel 3, post 2, story 1", () => {
    expect(CONTENT_TYPE_POINTS).toEqual({ REEL: 3, POST: 2, STORY: 1 });
  });

  it("todo tipo de conteúdo tem pontuação definida", () => {
    for (const type of CONTENT_TYPES) expect(CONTENT_TYPE_POINTS[type]).toBeGreaterThan(0);
  });

  it("soma quantidade e pontos por tipo", () => {
    expect(contentProduction({ REEL: 2, POST: 1, STORY: 3 })).toEqual({ count: 6, points: 11 });
  });

  it("sem conteúdo é zero", () => {
    expect(contentProduction({})).toEqual({ count: 0, points: 0 });
  });
});

describe("describeContentPost (histórico de ações)", () => {
  it("tipo · rede · data de publicação no fuso de Brasília", () => {
    // 01h UTC do dia 6 ainda é dia 5 em Brasília.
    const texto = describeContentPost({ type: "REEL", network: "INSTAGRAM", publishedAt: new Date("2026-10-06T01:00:00Z") });
    expect(texto).toBe("Reel · Instagram · 05/10/2026");
  });
});
