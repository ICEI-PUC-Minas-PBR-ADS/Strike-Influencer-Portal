import type { ReactNode } from "react";
import { Suspense } from "react";
import { DashboardTopBar } from "@/components/layout/DashboardTopBar";
import { Toast } from "@/components/shared/Toast";
import { conteudoDoInfluenciadorAtivo } from "@/lib/content/feature";

/**
 * Layout do painel do influenciador: concentra a navegação superior, antes
 * repetida página a página. A checagem de sessão continua NAS PÁGINAS
 * (verifyInfluencerSession), porque layouts não reexecutam a cada navegação
 * entre páginas filhas.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DashboardTopBar conteudoAtivo={conteudoDoInfluenciadorAtivo()} />
      <main id="main-content" className="contents">
        {children}
      </main>
      <Suspense fallback={null}>
        <Toast />
      </Suspense>
    </>
  );
}
