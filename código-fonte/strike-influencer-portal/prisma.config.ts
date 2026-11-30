import "dotenv/config";
import { defineConfig } from "prisma/config";

// As migrações usam a conexão direta quando existir: o pooler do Neon em modo transação não
// suporta os locks que o migrate precisa. DIRECT_DATABASE_URL é o nome do .env.example;
// DATABASE_URL_UNPOOLED é o que a integração Neon da Vercel cria sozinha. O app em execução
// continua usando DATABASE_URL (ver src/lib/prisma.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url:
      process.env["DIRECT_DATABASE_URL"] ??
      process.env["DATABASE_URL_UNPOOLED"] ??
      process.env["DATABASE_URL"],
  },
});
