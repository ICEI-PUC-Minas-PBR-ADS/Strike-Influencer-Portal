"use client";

import { usePathname } from "next/navigation";
import { TopBar } from "./TopBar";
import { NavMenu } from "./NavMenu";
import { DASHBOARD_NAV_ITEMS, type DashboardNavHref } from "./DashboardNav";

/** Rótulo exibido ao lado do logo em cada tela do painel; a principal fica sem. */
const LABELS: Partial<Record<DashboardNavHref, string>> = {
  "/dashboard/conquistas": "Conquistas",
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
export function DashboardTopBar({ conteudoAtivo }: { conteudoAtivo: boolean }) {
  const pathname = usePathname() as DashboardNavHref;
  // O menu "Conteúdos" some enquanto o registro pelo influenciador está oculto (lib/content/feature.ts).
  const itens = DASHBOARD_NAV_ITEMS.filter((item) => conteudoAtivo || item.href !== "/dashboard/content");
  return (
    <TopBar label={LABELS[pathname]}>
      <NavMenu
        itens={itens}
        active={pathname}
        sair={{ action: "/api/logout" }}
      />
    </TopBar>
  );
}
