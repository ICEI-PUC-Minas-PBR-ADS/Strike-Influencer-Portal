"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

/**
 * Copia um texto para a área de transferência com um clique (FE-05).
 * Sucesso vira "Copiado!" por 2 s e é anunciado numa região aria-live.
 * Se o clipboard não estiver disponível (contexto não seguro, navegador
 * antigo), seleciona o texto exibido na tela e avisa para copiar manualmente.
 */
export function CopyButton({
  text,
  label,
  /** id do elemento que mostra o texto, para o fallback selecionar. */
  targetId,
}: {
  text: string;
  label: string;
  targetId?: string;
}) {
  const [estado, setEstado] = useState<"parado" | "copiado" | "falhou">("parado");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function mostrar(novo: "copiado" | "falhou") {
    setEstado(novo);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setEstado("parado"), 2000);
  }

  async function copiar() {
    try {
      if (!navigator.clipboard) throw new Error("clipboard indisponível");
      await navigator.clipboard.writeText(text);
      mostrar("copiado");
    } catch {
      // Fallback: seleciona o texto na tela para o usuário copiar com Ctrl+C.
      if (targetId) {
        const alvo = document.getElementById(targetId);
        if (alvo) {
          const selecao = window.getSelection();
          const faixa = document.createRange();
          faixa.selectNodeContents(alvo);
          selecao?.removeAllRanges();
          selecao?.addRange(faixa);
        }
      }
      mostrar("falhou");
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        className="whitespace-nowrap px-2 py-1 text-xs"
        aria-label={label}
        title={label}
        onClick={copiar}
      >
        {estado === "copiado" ? "Copiado!" : "Copiar"}
      </Button>
      <span aria-live="polite" className="sr-only">
        {estado === "copiado" ? "Link copiado" : estado === "falhou" ? "Não foi possível copiar; o texto foi selecionado, use Ctrl+C" : ""}
      </span>
      {estado === "falhou" && (
        <span className="text-xs text-strike-danger">Selecione e copie com Ctrl+C</span>
      )}
    </span>
  );
}
