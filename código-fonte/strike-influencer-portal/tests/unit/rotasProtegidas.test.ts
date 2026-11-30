import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * TD-07 — invariante de segurança da seção 3.3 da spec: TODA rota sob
 * /api/admin e /api/dashboard confere a sessão DENTRO da própria rota,
 * além do proxy. Este teste varre os route.ts e falha se alguma rota nova
 * (ou refatorada) esquecer a guarda — protege o invariante durante as
 * refatorações sem depender de revisão manual.
 */
const GUARDAS = [
  "verificarAcessoDaRota(",
  "verifyAdminSession(",
  "verifyInfluencerSession(",
];

function rotasSob(pasta: string): string[] {
  const achadas: string[] = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) achadas.push(...rotasSob(caminho));
    else if (nome === "route.ts") achadas.push(caminho);
  }
  return achadas;
}

// Login e logout são, por definição, acessíveis sem sessão.
const SEM_SESSAO = [join("admin", "login"), join("admin", "logout")];

describe("TD-07: rotas de escrita conferem a sessão dentro da rota", () => {
  const raiz = join(process.cwd(), "src", "app", "api");
  const rotas = [...rotasSob(join(raiz, "admin")), ...rotasSob(join(raiz, "dashboard"))].filter(
    (caminho) => !SEM_SESSAO.some((livre) => caminho.includes(livre)),
  );

  it("encontrou as rotas protegidas (sanidade da varredura)", () => {
    expect(rotas.length).toBeGreaterThanOrEqual(20);
  });

  it.each(rotas.map((caminho) => [caminho.replace(process.cwd(), "")]))(
    "%s chama a verificação de sessão",
    (relativo) => {
      const conteudo = readFileSync(join(process.cwd(), relativo), "utf-8");
      const temGuarda = GUARDAS.some((guarda) => conteudo.includes(guarda));
      expect(temGuarda, `rota sem guarda de sessão: ${relativo}`).toBe(true);
    },
  );
});
