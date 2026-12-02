import { describe, expect, it } from "vitest";
import { redirecionar } from "@/lib/shared/redirecionar";

describe("redirecionar", () => {
  it("responde com Location relativo e 303 por padrão", () => {
    const resposta = redirecionar("/admin?ok=salvo");
    expect(resposta.status).toBe(303);
    expect(resposta.headers.get("location")).toBe("/admin?ok=salvo");
  });

  it("respeita o status informado", () => {
    expect(redirecionar("/", 302).status).toBe(302);
    expect(redirecionar("/login", 307).status).toBe(307);
  });

  it("recusa endereços externos ou ambíguos", () => {
    expect(() => redirecionar("https://exemplo.com")).toThrow();
    expect(() => redirecionar("//exemplo.com/x")).toThrow();
    expect(() => redirecionar("/\\exemplo.com")).toThrow();
    expect(() => redirecionar("admin")).toThrow();
  });
});
