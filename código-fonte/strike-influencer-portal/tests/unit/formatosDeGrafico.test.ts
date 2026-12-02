import { describe, expect, it } from "vitest";
import { formatar, formatarCompacto, tetoRedondo } from "@/components/charts/formatos";

describe("formatos dos gráficos", () => {
  it("teto redondo cai em 1, 2, 2,5, 5 ou 10 × potência de 10", () => {
    expect(tetoRedondo(0)).toBe(1);
    expect(tetoRedondo(-5)).toBe(1);
    expect(tetoRedondo(7)).toBe(10);
    expect(tetoRedondo(12)).toBe(20);
    expect(tetoRedondo(21)).toBe(25);
    expect(tetoRedondo(48_230)).toBe(50_000);
    expect(tetoRedondo(100)).toBe(100);
  });

  it("valor completo e compacto em português", () => {
    expect(formatar("brl", 1234.5).replace(/\s/g, " ")).toBe("R$ 1.234,50");
    expect(formatar("numero", 1234)).toBe("1.234");
    expect(formatarCompacto("brl", 0)).toBe("R$ 0");
    expect(formatarCompacto("numero", 0)).toBe("0");
    expect(formatarCompacto("brl", 20_000).replace(/\s/g, " ")).toBe("R$ 20 mil");
  });
});
