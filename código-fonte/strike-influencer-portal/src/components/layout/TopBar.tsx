import type { ReactNode } from "react";
import Image from "next/image";

/**
 * Barra do topo das telas logadas. Linha 1: marca e etiqueta à esquerda,
 * ações da página (botões) à direita. No computador o menu desce para a
 * linha 2; no celular fica o botão do menu (ver .topbar-acoes em globals.css).
 */
export function TopBar({ label, children }: { label?: string; children?: ReactNode }) {
  return (
    <header className="border-b border-white/10 bg-strike-night text-strike-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-3 px-4 py-4 sm:px-6">
        <div className="mr-auto flex items-center gap-2.5">
          <Image src="/strike-logo.png" alt="Strike" width={544} height={220} className="h-5 w-auto" priority />
          {label && (
            <span className="rounded-[3px] bg-strike-yellow px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-strike-night">
              {label}
            </span>
          )}
        </div>
        {children && <div className="topbar-acoes">{children}</div>}
      </div>
    </header>
  );
}
