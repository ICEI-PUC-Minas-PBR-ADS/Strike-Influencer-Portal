import { describe, expect, it } from "vitest";
import { MAX_SEARCH_LENGTH, PAGE_SIZE, pageWindow, resolvePage, resolveSearch } from "@/lib/shared/pagination";

describe("resolvePage (FE-08)", () => {
  it("parâmetro inválido vira página 1", () => {
    for (const param of ["abc", "-1", "0", "1.5", "", undefined]) {
      expect(resolvePage(param, 45).page, `param=${param}`).toBe(1);
    }
  });
  it("acima do total vira a última página", () => {
    expect(resolvePage("9999", 45).page).toBe(3);
  });
  it("calcula skip/take e total de páginas", () => {
    const p = resolvePage("2", 45);
    expect(p).toEqual({ page: 2, totalPages: 3, totalItems: 45, skip: PAGE_SIZE, take: PAGE_SIZE });
  });
  it("lista vazia tem uma página", () => {
    expect(resolvePage("3", 0)).toMatchObject({ page: 1, totalPages: 1, skip: 0 });
  });
  it("aceita tamanho de página diferente", () => {
    expect(resolvePage("2", 10, 5)).toMatchObject({ page: 2, totalPages: 2, skip: 5, take: 5 });
  });
});

describe("resolveSearch (FE-08)", () => {
  it("tira espaços das pontas e limita o tamanho", () => {
    expect(resolveSearch("  ana ")).toBe("ana");
    expect(resolveSearch("x".repeat(500))).toHaveLength(MAX_SEARCH_LENGTH);
  });
  it("vazio ou só espaços vira undefined", () => {
    expect(resolveSearch("")).toBeUndefined();
    expect(resolveSearch("   ")).toBeUndefined();
    expect(resolveSearch(undefined)).toBeUndefined();
  });
});

describe("pageWindow (FE-08)", () => {
  it("poucas páginas: lista todas", () => {
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
  });
  it("muitas páginas: primeira, vizinhas e última com reticências", () => {
    expect(pageWindow(10, 20)).toEqual([1, null, 8, 9, 10, 11, 12, null, 20]);
  });
  it("no começo e no fim não repete nem pula vizinhas", () => {
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, null, 20]);
    expect(pageWindow(20, 20)).toEqual([1, null, 18, 19, 20]);
  });
  it("uma página só", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
  });
});
