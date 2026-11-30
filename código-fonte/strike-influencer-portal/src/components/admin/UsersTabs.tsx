import Link from "next/link";
import type { SessaoAdmin } from "@/lib/auth/dal";
import { temNivel } from "@/lib/auth/adminRoles";

export type UsersTabHref =
  | "/admin/users"
  | "/admin/influencers/pending"
  | "/admin/users/admins"
  | "/admin/users/profile";

/** Abas do menu "Usuários" do admin. A aba de administradores só aparece para o dono. */
export function UsersTabs({
  active,
  sessao,
  pendentes,
}: {
  active: UsersTabHref;
  sessao: SessaoAdmin;
  pendentes: number;
}) {
  const abas: Array<{ href: UsersTabHref; label: string }> = [
    { href: "/admin/users", label: "Influenciadores" },
    { href: "/admin/influencers/pending", label: `Cadastros pendentes${pendentes > 0 ? ` (${pendentes})` : ""}` },
  ];
  if (temNivel(sessao.role, "OWNER")) abas.push({ href: "/admin/users/admins", label: "Administradores" });
  abas.push({ href: "/admin/users/profile", label: "Meu perfil" });

  return (
    <nav className="mb-6 flex flex-wrap gap-1 border-b border-strike-border text-sm">
      {abas.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          className={
            aba.href === active
              ? "-mb-px border-b-2 border-strike-black px-3 py-2 font-semibold"
              : "px-3 py-2 text-strike-muted hover:text-strike-black"
          }
        >
          {aba.label}
        </Link>
      ))}
    </nav>
  );
}
