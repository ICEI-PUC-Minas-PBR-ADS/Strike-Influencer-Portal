import { describe, expect, it } from "vitest";
import { InscricaoSchema } from "@/lib/influencers/schemaInscricao";
import { emailSchema } from "@/lib/auth/emailSchema";

const VALIDA = {
  name: "Maria Teste",
  email: " Maria.Teste@Exemplo.COM ",
  phone: "(11) 91234-5678",
  cpf: "52998224725",
  shirtSize: "M",
  addressStreet: "Rua A",
  addressNumber: "10",
  addressComplement: "",
  addressNeighborhood: "Centro",
  addressCity: "São Paulo",
  addressState: "SP",
  addressZip: "01000-000",
  desiredCouponCode: "MARIA10",
};

describe("InscricaoSchema", () => {
  it("aceita a inscrição, normaliza o e-mail e formata o CPF", () => {
    const r = InscricaoSchema.safeParse(VALIDA);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.email).toBe("maria.teste@exemplo.com");
    expect(r.data.cpf).toBe("529.982.247-25");
    expect(r.data.addressComplement).toBeUndefined();
  });

  it("recusa CPF com verificador errado, apontando o campo cpf", () => {
    const r = InscricaoSchema.safeParse({ ...VALIDA, cpf: "529.982.247-26" });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.error.issues.some((i) => i.path[0] === "cpf")).toBe(true);
  });

  it("descarta campos que não são da inscrição (ex.: aceitePrivacidade)", () => {
    const r = InscricaoSchema.safeParse({ ...VALIDA, aceitePrivacidade: "on", status: "ACTIVE" });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect("aceitePrivacidade" in r.data).toBe(false);
    expect("status" in r.data).toBe(false);
  });

  it("recusa e-mail inválido", () => {
    expect(InscricaoSchema.safeParse({ ...VALIDA, email: "nao-e-email" }).success).toBe(false);
  });
});

describe("emailSchema", () => {
  it("normaliza antes de validar", () => {
    expect(emailSchema().parse("  ANA@X.com\n")).toBe("ana@x.com");
  });

  it("respeita o tamanho máximo", () => {
    expect(emailSchema(10).safeParse("abcdef@x.com").success).toBe(false);
  });

  it("recusa o que não é texto", () => {
    expect(emailSchema().safeParse(null).success).toBe(false);
  });
});
