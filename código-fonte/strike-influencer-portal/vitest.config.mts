import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Os módulos de domínio importam "server-only" (que lança fora de um Server
// Component) e "@/lib/prisma" (que abre conexão). Nos testes unitários os dois
// viram stubs vazios: testa-se só a lógica pura, sem banco e sem Next.
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
  },
  resolve: {
    alias: [
      { find: "server-only", replacement: fileURLToPath(new URL("./tests/unit/stubs/vazio.ts", import.meta.url)) },
      { find: "@/lib/prisma", replacement: fileURLToPath(new URL("./tests/unit/stubs/vazio.ts", import.meta.url)) },
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
    ],
  },
});
