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
    <nav className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap border-b border-strike-border text-[13px] font-bold uppercase tracking-[0.06em]">
      {abas.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          className={
            aba.href === active
              ? "-mb-px border-b-[3px] border-strike-yellow px-3 py-2.5 text-strike-black"
              : "border-b-[3px] border-transparent px-3 py-2.5 text-strike-muted hover:text-strike-black"
          }
        >
          {aba.label}
        </Link>
      ))}
    </nav>
  );
}
