import { describe, expect, it } from "vitest";
import { escolherDriverDoBanco } from "@/lib/dbDriver";

describe("escolherDriverDoBanco", () => {
  it("Neon usa o driver serverless", () => {
    expect(escolherDriverDoBanco("postgresql://u:p@ep-x-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require")).toBe("neon");
  });
  it("Postgres local, em contêiner ou de outro provedor usa pg", () => {
    expect(escolherDriverDoBanco("postgresql://u:p@localhost:5432/strike")).toBe("pg");
    expect(escolherDriverDoBanco("postgresql://u:p@127.0.0.1:5432/strike")).toBe("pg");
    expect(escolherDriverDoBanco("postgresql://strike:segredo@db:5432/strike")).toBe("pg");
    expect(escolherDriverDoBanco("postgresql://u:p@banco.exemplo.com.br:5432/strike")).toBe("pg");
  });
  it("host parecido com Neon não engana", () => {
    expect(escolherDriverDoBanco("postgresql://u:p@neon.tech.exemplo.com/db")).toBe("pg");
  });
  it("DATABASE_DRIVER força a escolha", () => {
    expect(escolherDriverDoBanco("postgresql://u:p@db:5432/x", "neon")).toBe("neon");
    expect(escolherDriverDoBanco("postgresql://u:p@ep.neon.tech/x", "pg")).toBe("pg");
    expect(escolherDriverDoBanco("postgresql://u:p@db:5432/x", "outro")).toBe("pg");
  });
  it("endereço vazio ou inválido cai no pg (build sem banco)", () => {
    expect(escolherDriverDoBanco("")).toBe("pg");
  });
});
