"use client";

import { useEffect } from "react";

/** Último recurso: erro no próprio layout raiz. Precisa renderizar html/body. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f0f0f0", color: "#1a1a1a" }}>
        <div style={{ maxWidth: 420, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Algo deu errado</h1>
          <p style={{ fontSize: 14, color: "#666666", marginBottom: 24 }}>
            Não conseguimos carregar a página. Tente de novo; se continuar, avise a equipe.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "#1a1a1a",
              color: "#ffffff",
              border: 0,
              borderRadius: 6,
              padding: "10px 20px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  );
}
