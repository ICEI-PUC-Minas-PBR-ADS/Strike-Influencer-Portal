import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const schema = readFileSync(join(process.cwd(), "prisma", "schema.prisma"), "utf-8");
const modelo = (nome: string) => {
  const inicio = schema.indexOf(`model ${nome} {`);
  return schema.slice(inicio, schema.indexOf("\n}", inicio));
};

describe("índices compostos para consultas por período", () => {
  it("Order(couponId, orderedAt)", () => {
    expect(modelo("Order")).toContain("@@index([couponId, orderedAt])");
  });

  it("ClickEvent(utmLinkId, clickedAt)", () => {
    expect(modelo("ClickEvent")).toContain("@@index([utmLinkId, clickedAt])");
  });

  it("a migração cria os dois com os nomes que o Prisma espera", () => {
    const sql = readFileSync(
      join(process.cwd(), "prisma", "migrations", "20261006120500_indices_compostos", "migration.sql"),
      "utf-8",
    );
    expect(sql).toContain('CREATE INDEX "Order_couponId_orderedAt_idx" ON "Order"("couponId", "orderedAt");');
    expect(sql).toContain(
      'CREATE INDEX "ClickEvent_utmLinkId_clickedAt_idx" ON "ClickEvent"("utmLinkId", "clickedAt");',
    );
  });
});
