import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  AppError,
  BusinessRuleError,
  IntegrationError,
  NotFoundError,
  ValidationError,
  mapErrorToResponse,
} from "@/lib/errors";

const req = () => new NextRequest("http://localhost:3000/api/teste");

describe("erros tipados (AR-03)", () => {
  it("cada subclasse carrega status e código próprios", () => {
    expect(new ValidationError().status).toBe(400);
    expect(new ValidationError().codigo).toBe("invalid");
    expect(new NotFoundError().status).toBe(404);
    expect(new BusinessRuleError("cupom em uso", "coupon_taken").status).toBe(409);
    expect(new IntegrationError("Yampi fora").status).toBe(502);
    expect(new BusinessRuleError("x", "y")).toBeInstanceOf(AppError);
  });

  it("com redirecionador, AppError vira 303 para a URL do código", () => {
    const resposta = mapErrorToResponse(
      new BusinessRuleError("cupom em uso", "coupon_taken"),
      req(),
      (codigo) => `/admin/influencers/abc/approve?error=${codigo}`,
    );
    expect(resposta.status).toBe(303);
    // Relativo: funciona igual na Vercel, no contêiner e atrás de proxy.
    expect(resposta.headers.get("location")).toBe("/admin/influencers/abc/approve?error=coupon_taken");
  });

  it("sem redirecionador, AppError vira JSON com o status do erro", async () => {
    const resposta = mapErrorToResponse(new NotFoundError(), req());
    expect(resposta.status).toBe(404);
    expect(await resposta.json()).toEqual({ error: "nao-encontrado" });
  });

  it("erro desconhecido vira 500 genérico sem vazar detalhe", async () => {
    const silencio = vi.spyOn(console, "error").mockImplementation(() => {});
    const resposta = mapErrorToResponse(new Error("segredo interno: senha=123"), req());
    expect(resposta.status).toBe(500);
    const corpo = await resposta.json();
    expect(JSON.stringify(corpo)).not.toContain("segredo");
    expect(corpo).toEqual({ error: "Erro interno" });
    silencio.mockRestore();
  });

  it("erro desconhecido com redirecionador também não redireciona (500 limpo)", () => {
    const silencio = vi.spyOn(console, "error").mockImplementation(() => {});
    const resposta = mapErrorToResponse("string solta", req(), () => "/qualquer");
    expect(resposta.status).toBe(500);
    silencio.mockRestore();
  });
});
