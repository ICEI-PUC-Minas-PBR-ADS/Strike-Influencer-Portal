"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface ItemDeNavegacao {
  href: string;
  label: string;
  /** Contador de pendências exibido ao lado do rótulo (ex.: conferências). */
  count?: number;
  /** Estilo mais apagado (ex.: link do perfil com o primeiro nome). */
  discreto?: boolean;
  title?: string;
}

/**
 * Navegação do topo com UMA lista de itens para desktop e mobile (FE-06).
 * Desktop (≥ md): links inline, como antes. Mobile: botão hambúrguer com
 * aria-expanded/aria-controls; painel fecha com Esc (foco volta ao botão),
 * ao clicar num item e ao mudar de rota; alvos de toque ≥ 44 px; o botão
 * "Sair" (POST) vive dentro do menu.
 */
export function NavMenu({
  itens,
  active,
  sair,
}: {
  itens: ItemDeNavegacao[];
  active?: string;
  sair: { action: string };
}) {
  // O estado guarda EM QUAL rota o menu foi aberto: mudou a rota, "aberto"
  // deriva para falso sozinho — sem setState em efeito (regra do lint).
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const idPainel = useId();
  const pathname = usePathname();
  const aberto = abertoEm === pathname;

  function fecharComFoco() {
    setAbertoEm(null);
    requestAnimationFrame(() => botaoRef.current?.focus());
  }

  const classeLink = (item: ItemDeNavegacao) =>
    item.href === active
      ? "text-strike-yellow"
      : item.discreto
        ? "text-white/50 hover:text-white"
        : "text-white/70 hover:text-white";

  const rotulo = (item: ItemDeNavegacao) =>
    `${item.label}${item.count !== undefined && item.count > 0 ? ` (${item.count})` : ""}`;

  return (
    <nav className="relative">
      {/* Desktop: as telas numa linha só (rola para o lado se faltar espaço); perfil e Sair à direita. */}
      <div className="hidden items-center gap-6 text-[13px] font-bold uppercase tracking-[0.06em] md:flex xl:text-[14px]">
        <div className="flex min-w-0 flex-1 items-center gap-x-5 overflow-x-auto whitespace-nowrap xl:gap-x-6">
          {itens
            .filter((item) => !item.discreto)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 border-b-[3px] pb-1.5 pt-1 ${item.href === active ? "border-strike-yellow" : "border-transparent"} ${classeLink(item)}`}
                title={item.title}
              >
                {rotulo(item)}
              </Link>
            ))}
        </div>
        <div className="flex shrink-0 items-center gap-4 whitespace-nowrap">
          {itens
            .filter((item) => item.discreto)
            .map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 ${item.href === active ? "text-strike-yellow" : "text-white/70 hover:text-white"}`}
                title={item.title}
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[12px] text-strike-white"
                >
                  {item.label.charAt(0)}
                </span>
                {rotulo(item)}
              </Link>
            ))}
          <form method="POST" action={sair.action}>
            <button type="submit" className="font-bold uppercase text-white/70 hover:text-white">
              Sair
            </button>
          </form>
        </div>
      </div>

      {/* Mobile: hambúrguer + painel */}
      <div className="md:hidden">
        <button
          ref={botaoRef}
          type="button"
          aria-expanded={aberto}
          aria-controls={idPainel}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          title={aberto ? "Fechar menu" : "Abrir menu"}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-2xl leading-none text-white/90 hover:text-white"
          onClick={() => setAbertoEm(aberto ? null : pathname)}
        >
          <span aria-hidden="true">{aberto ? "✕" : "☰"}</span>
        </button>

        {aberto && (
          <div
            id={idPainel}
            className="absolute right-0 top-full z-40 mt-2 w-60 rounded-lg border border-white/10 bg-strike-night p-2 shadow-lg"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                fecharComFoco();
              }
            }}
          >
            {itens.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`block min-h-11 rounded-md px-3 py-3 text-sm font-bold uppercase tracking-[0.06em] ${classeLink(item)}`}
                title={item.title}
                onClick={() => setAbertoEm(null)}
              >
                {rotulo(item)}
              </Link>
            ))}
            <form method="POST" action={sair.action}>
              <button
                type="submit"
                className="block min-h-11 w-full rounded-md px-3 py-3 text-left text-sm text-white/70 hover:text-white"
              >
                Sair
              </button>
            </form>
          </div>
        )}
      </div>
    </nav>
  );
}
