"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui";
import { MAX_SEARCH_LENGTH } from "@/lib/shared/pagination";

const DEBOUNCE_MS = 300;

/**
 * Campo de busca das listagens (FE-08). Vai dentro do formulário GET de
 * filtros, como `name="q"`, então Enter e o botão "Filtrar" funcionam sem
 * JavaScript. Com JavaScript, ~300 ms depois de parar de digitar troca a URL
 * com `router.replace` (não `push`, para não encher o histórico), mantendo os
 * outros filtros e voltando para a página 1.
 */
export function SearchInput({
  defaultValue,
  placeholder,
  ariaLabel,
}: {
  defaultValue?: string;
  placeholder: string;
  ariaLabel: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [valor, setValor] = useState(defaultValue ?? "");

  useEffect(() => {
    const q = valor.trim();
    // Já está na URL (inclusive na primeira renderização): nada a fazer.
    if ((searchParams.get("q") ?? "") === q) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (q) params.set("q", q);
      else params.delete("q");
      params.delete("page");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [valor, pathname, router, searchParams]);

  return (
    <Input
      type="search"
      name="q"
      role="searchbox"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={valor}
      maxLength={MAX_SEARCH_LENGTH}
      onChange={(event) => setValor(event.target.value)}
      className="!w-56"
    />
  );
}
