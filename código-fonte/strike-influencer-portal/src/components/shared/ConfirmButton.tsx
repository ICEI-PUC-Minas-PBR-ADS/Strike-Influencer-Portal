"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

/**
 * Botão de ação destrutiva com confirmação inline (FE-03): o primeiro clique
 * troca o botão por "pergunta + Confirmar + Cancelar"; só o Confirmar submete
 * o POST (mesma URL de antes, então as suítes por curl não mudam).
 *
 * Teclado: ao entrar em confirmação o foco vai para o Confirmar; Esc ou
 * Cancelar voltam o foco ao botão original. Sem JavaScript a ação não
 * dispara (falha fechada).
 */
export function ConfirmButton({
  action,
  confirmText,
  fields = {},
  variant = "ghost",
  className,
  children,
}: {
  /** URL do POST (a mesma do form antigo). */
  action: string;
  /** Pergunta específica, ex.: "Excluir este conteúdo?". */
  confirmText: string;
  /** Campos ocultos do form (ex.: returnTo, month). */
  fields?: Record<string, string>;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
  children: React.ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  function cancelar() {
    setConfirming(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }

  if (!confirming) {
    return (
      <Button
        ref={triggerRef}
        type="button"
        variant={variant}
        className={className}
        onClick={() => setConfirming(true)}
      >
        {children}
      </Button>
    );
  }

  return (
    <form
      method="POST"
      action={action}
      className="inline-flex flex-wrap items-center gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          cancelar();
        }
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <span className="text-xs font-medium">{confirmText}</span>
      <Button ref={confirmRef} type="submit" variant="primary" className="px-2 py-1 text-xs">
        Confirmar
      </Button>
      <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={cancelar}>
        Cancelar
      </Button>
    </form>
  );
}
