import { describe, expect, it } from "vitest";
import {
  buildProductPerformance,
  normalizeModelKey,
  SEM_MODELO_KEY,
  sumProductPerformance,
} from "@/lib/products/performance";

const vendas = [
  { title: "Camiseta Strike Classic", units: 5, itemsValue: 449.5 },
  { title: "Boné Strike Logo", units: 2, itemsValue: 119.8 },
  { title: "Moletom Strike Oversized", units: 2, itemsValue: 399.8 },
];

describe("buildProductPerformance (FT-01c)", () => {
  it("ordena por unidades, depois valor dos itens, depois título", () => {
    const linhas = buildProductPerformance(vendas, []);
    expect(linhas.map((l) => l.title)).toEqual([
      "Camiseta Strike Classic",
      "Moletom Strike Oversized", // empata em 2 unidades com o boné, mas vale mais
      "Boné Strike Logo",
    ]);
  });

  it("junta vídeos ao modelo pelo título, somando variações e ignorando acento/caixa", () => {
    const linhas = buildProductPerformance(
      [
        { title: "Camiseta Strike Classic", units: 3, itemsValue: 269.7 },
        { title: "camiseta strike CLASSIC ", units: 2, itemsValue: 179.8 }, // outra variação, mesmo modelo
      ],
      [{ productId: "p1", title: "Camiseta Strike Clássic", videos: 4 }],
    );
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({ units: 5, videos: 4 });
    expect(linhas[0].itemsValue).toBeCloseTo(449.5);
  });

  it("modelo com vídeos e sem vendas entra na lista", () => {
    const linhas = buildProductPerformance(vendas, [{ productId: "p9", title: "Jaqueta Corta-Vento", videos: 1 }]);
    const jaqueta = linhas.find((l) => l.title === "Jaqueta Corta-Vento");
    expect(jaqueta).toMatchObject({ units: 0, itemsValue: 0, videos: 1 });
  });

  it("conteúdo sem modelo vira a linha 'Sem modelo informado' (título nulo), por último nos empates", () => {
    const linhas = buildProductPerformance(
      [],
      [
        { productId: null, title: null, videos: 2 },
        { productId: "p9", title: "Jaqueta", videos: 2 },
      ],
    );
    expect(linhas.map((l) => l.key)).toEqual([normalizeModelKey("Jaqueta"), SEM_MODELO_KEY]);
    expect(linhas[1].title).toBeNull();
  });

  it("modelo que vendeu e ainda não tem vídeo fica com videos = 0", () => {
    const [linha] = buildProductPerformance([vendas[0]], []);
    expect(linha.videos).toBe(0);
  });

  it("listas vazias dão tabela vazia", () => {
    expect(buildProductPerformance([], [])).toEqual([]);
  });

  it("a soma da tabela é a soma das entradas", () => {
    const totais = sumProductPerformance(buildProductPerformance(vendas, [{ productId: "p1", title: "Boné Strike Logo", videos: 3 }]));
    expect(totais.units).toBe(9);
    expect(totais.itemsValue).toBeCloseTo(969.1);
    expect(totais.videos).toBe(3);
  });
});
