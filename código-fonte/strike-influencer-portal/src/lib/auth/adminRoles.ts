/**
 * Níveis de acesso do admin. Compartilhado entre servidor e componentes, por
 * isso não importa o Prisma nem "server-only".
 */
export type AdminRole = "VIEWER" | "MANAGER" | "OWNER";

const ORDEM: Record<AdminRole, number> = { VIEWER: 0, MANAGER: 1, OWNER: 2 };

export const NIVEIS: ReadonlyArray<{ valor: AdminRole; rotulo: string; descricao: string }> = [
  { valor: "OWNER", rotulo: "Dono", descricao: "Tudo, inclusive criar e desativar administradores." },
  {
    valor: "MANAGER",
    rotulo: "Gestor",
    descricao:
      "Opera o portal inteiro (influenciadores, envios, conteúdos, vídeos), sem mexer em administradores.",
  },
  { valor: "VIEWER", rotulo: "Leitura", descricao: "Só vê painéis e relatórios." },
];

export const ADMIN_ROLES = ["VIEWER", "MANAGER", "OWNER"] as const;

export function rotuloDoNivel(role: AdminRole): string {
  return NIVEIS.find((n) => n.valor === role)?.rotulo ?? role;
}

/** Verdadeiro quando `role` é igual ou mais amplo que `minimo`. */
export function temNivel(role: AdminRole, minimo: AdminRole): boolean {
  return ORDEM[role] >= ORDEM[minimo];
}
