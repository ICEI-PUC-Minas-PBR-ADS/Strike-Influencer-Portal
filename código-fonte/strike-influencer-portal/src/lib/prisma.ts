import { PrismaClient } from "@/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { escolherDriverDoBanco } from "@/lib/dbDriver";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * O driver sai do endereço do banco (lib/dbDriver.ts): Neon na Vercel, `pg` para
 * Postgres local, em contêiner (Docker) ou de qualquer outro provedor.
 */
function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL ?? "";
  const adapter =
    escolherDriverDoBanco(connectionString, process.env.DATABASE_DRIVER) === "neon"
      ? new PrismaNeon({ connectionString })
      : new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
