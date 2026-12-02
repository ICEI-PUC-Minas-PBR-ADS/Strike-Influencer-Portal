"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Largura real do contêiner, em pixels. Os gráficos desenham o SVG na largura
 * de verdade (viewBox = largura medida) para o texto sair sempre no tamanho
 * escrito, no computador e no celular, sem encolher junto com o desenho.
 * No servidor e no primeiro quadro usa `padrao`.
 */
export function useLargura<T extends HTMLElement>(padrao: number) {
  const ref = useRef<T>(null);
  const [largura, setLargura] = useState(padrao);
  useEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    const observador = new ResizeObserver(([entrada]) => {
      const medida = Math.round(entrada.contentRect.width);
      if (medida > 0) setLargura(medida);
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);
  return { ref, largura };
}
