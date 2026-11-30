import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tentarEnviarLink } from "@/lib/auth/tentarEnviarLink";

describe("tentarEnviarLink", () => {
  it("envio bem-sucedido", async () => {
    const log = vi.fn();
    expect(await tentarEnviarLink(async () => {}, log)).toBe("enviado");
    expect(log.mock.calls.length).toBe(0);
  });

  it("falha do provedor vira 'falhou' e vai para o log, sem lançar", async () => {
    const log = vi.fn();
    const resultado = await tentarEnviarLink(async () => {
      throw new Error("Failed to send magic link email: rate limit");
    }, log);
    expect(resultado).toBe("falhou");
    expect(log.mock.calls.length).toBe(1);
    expect(String(log.mock.calls[0][1])).toContain("rate limit");
  });

  it("variável de ambiente ausente também não derruba", async () => {
    const log = vi.fn();
    expect(
      await tentarEnviarLink(async () => {
        throw new Error("Missing required env var: RESEND_API_KEY");
      }, log),
    ).toBe("falhou");
  });
});

describe("rota de login", () => {
  const rota = readFileSync(join(process.cwd(), "src", "app", "api", "login", "route.ts"), "utf-8");

  it("não chama o envio sem a proteção", () => {
    expect(rota).toContain("tentarEnviarLink(() => issueAndSendMagicLink(influencer))");
    expect(rota).not.toContain("await issueAndSendMagicLink(");
  });

  it("falha leva à mensagem amigável", () => {
    expect(rota).toContain("/login?error=envio");
    const pagina = readFileSync(join(process.cwd(), "src", "app", "login", "page.tsx"), "utf-8");
    expect(pagina).toContain('error === "envio"');
  });
});
