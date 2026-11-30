import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ler = (...p: string[]) => readFileSync(join(process.cwd(), ...p), "utf-8");

describe("cron de limpeza do limite de tentativas", () => {
  const rota = ler("src", "app", "api", "cron", "limpar-tentativas", "route.ts");

  it("confere o CRON_SECRET antes de apagar", () => {
    expect(rota.indexOf("isAuthorizedCronRequest(request)")).toBeGreaterThan(0);
    expect(rota.indexOf("isAuthorizedCronRequest(request)")).toBeLessThan(rota.indexOf("limparTentativasVencidas()"));
  });

  it("apaga só baldes vencidos (resetAt no passado)", () => {
    expect(ler("src", "lib", "auth", "rateLimit.ts")).toContain("where: { resetAt: { lt: agora } }");
  });

  it("está agendado 1x por dia no vercel.json", () => {
    const { crons } = JSON.parse(ler("vercel.json")) as { crons: { path: string; schedule: string }[] };
    const agendado = crons.find((c) => c.path === "/api/cron/limpar-tentativas");
    expect(agendado?.schedule).toBe("0 7 * * *");
  });
});
