import type { AdminNavCounts } from "@/lib/admin/adminCounts";
import type { SessaoAdmin } from "@/lib/auth/dal";
import { NavMenu, type ItemDeNavegacao } from "@/components/layout/NavMenu";

/** `title` vira a dica ao passar o mouse: o que a equipe resolve em cada tela. */
const NAV_ITEMS = [
  { href: "/admin/panorama", label: "Panorama", title: "Como está o mês e o que precisa de você hoje" },
  { href: "/admin", label: "Influenciadores", title: "Vendas, comissão e pagamento de cada um no mês" },
  { href: "/admin/analytics", label: "Análises", title: "Comparar períodos, ROI e pontuação" },
  { href: "/admin/goals", label: "Metas", title: "Meta mensal de vendas e de conteúdo" },
  { href: "/admin/shipments", label: "Envios", title: "Produtos enviados e o retorno de cada envio" },
  { href: "/admin/content", label: "Conteúdos", title: "Registrar e conferir o que os influenciadores postaram" },
  { href: "/admin/prospects", label: "Prospecção", title: "Candidatos a influenciador" },
  { href: "/admin/videos", label: "Vídeos", title: "Vídeos da tela Como usar do influenciador" },
  { href: "/admin/users", label: "Usuários", title: "Influenciadores, inscrições e administradores" },
] as const;

export type AdminNavHref = (typeof NAV_ITEMS)[number]["href"];

/** Itens que mostram um contador de pendências ao lado do rótulo. */
const COUNT_BY_HREF: Partial<Record<AdminNavHref, keyof AdminNavCounts>> = {
  "/admin/users": "pendingInfluencers",
  "/admin/content": "pendingContent",
  "/admin/prospects": "prospectFollowUpsDue",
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
      title: item.title,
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
