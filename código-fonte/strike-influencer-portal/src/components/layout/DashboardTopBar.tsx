"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "./TopBar";
import { NavMenu } from "./NavMenu";
import { DASHBOARD_NAV_ITEMS, type DashboardNavHref } from "./DashboardNav";

/** Rótulo exibido ao lado do logo em cada tela do painel; a principal fica sem. */
const LABELS: Partial<Record<DashboardNavHref, string>> = {
  "/dashboard/links": "Links de produtos",
  "/dashboard/content": "Conteúdos",
  "/dashboard/videos": "Como usar",
  "/dashboard/security": "Senha",
};

/**
 * Barra superior do painel do influenciador, usada pelo layout de /dashboard.
 * O link ativo e o rótulo saem da própria rota, então nenhuma página precisa
 * repetir a navegação; o NavMenu cuida do desktop e do menu mobile (FE-06).
 */
export function DashboardTopBar() {
  const pathname = usePathname() as DashboardNavHref;
  return (
    <TopBar label={LABELS[pathname]}>
      <NavMenu
        itens={[...DASHBOARD_NAV_ITEMS]}
        active={pathname}
        sair={{ action: "/api/logout" }}
      />
    </TopBar>
  );
}
