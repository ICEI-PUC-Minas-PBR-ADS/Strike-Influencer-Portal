import type { AdminNavCounts } from "@/lib/admin/adminCounts";
import type { SessaoAdmin } from "@/lib/auth/dal";
import { NavMenu, type ItemDeNavegacao } from "@/components/layout/NavMenu";

const NAV_ITEMS = [
  { href: "/admin", label: "Influenciadores" },
  { href: "/admin/analytics", label: "Análises" },
  { href: "/admin/shipments", label: "Envios" },
  { href: "/admin/content", label: "Conteúdos" },
  { href: "/admin/videos", label: "Vídeos" },
  { href: "/admin/users", label: "Usuários" },
] as const;

export type AdminNavHref = (typeof NAV_ITEMS)[number]["href"];

/** Itens que mostram um contador de pendências ao lado do rótulo. */
const COUNT_BY_HREF: Partial<Record<AdminNavHref, keyof AdminNavCounts>> = {
  "/admin/users": "pendingInfluencers",
  "/admin/content": "pendingContent",
};

/**
 * Navegação principal do admin. Monta UMA lista de itens (com contadores e o
 * link do perfil) e delega ao NavMenu, que cuida do desktop e do menu mobile.
 */
export function AdminNav({
  active,
  counts,
  sessao,
}: {
  active: AdminNavHref;
  counts: AdminNavCounts;
  sessao?: SessaoAdmin;
}) {
  const itens: ItemDeNavegacao[] = NAV_ITEMS.map((item) => {
    const countKey = COUNT_BY_HREF[item.href];
    return {
      href: item.href,
      label: item.label,
      count: countKey ? counts[countKey] : undefined,
    };
  });

  if (sessao) {
    itens.push({
      href: "/admin/users/profile",
      label: sessao.name.split(" ")[0],
      discreto: true,
      title: "Meu perfil",
    });
  }

  return <NavMenu itens={itens} active={active} sair={{ action: "/api/admin/logout" }} />;
}
