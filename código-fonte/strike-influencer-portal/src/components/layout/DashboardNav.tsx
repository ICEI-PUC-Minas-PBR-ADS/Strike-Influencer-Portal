/**
 * Itens da navegação do painel do influenciador. A renderização (desktop e
 * menu mobile) é do NavMenu, usado pelo DashboardTopBar — esta é a lista
 * única compartilhada (FE-06).
 */
export const DASHBOARD_NAV_ITEMS = [
  { href: "/dashboard", label: "Painel" },
  { href: "/dashboard/conquistas", label: "Conquistas" },
  { href: "/dashboard/links", label: "Meus links" },
  { href: "/dashboard/content", label: "Conteúdos" },
  { href: "/dashboard/videos", label: "Como usar" },
  { href: "/dashboard/security", label: "Senha" },
] as const;

export type DashboardNavHref = (typeof DASHBOARD_NAV_ITEMS)[number]["href"];
