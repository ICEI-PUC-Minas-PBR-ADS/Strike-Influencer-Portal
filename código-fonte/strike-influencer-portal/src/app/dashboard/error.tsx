"use client";

import { useEffect } from "react";
import { Button, Card } from "@/components/ui";

/** Erro inesperado nas telas de painel do influenciador. Mensagem amigável, sem detalhe técnico;
 * o erro completo fica no log do servidor/console. */
export default function DashboardError({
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
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card className="text-center">
        <h1 className="mb-2 text-2xl font-bold">Algo deu errado</h1>
        <p className="mb-6 text-sm text-strike-muted">
          Não conseguimos carregar esta tela. Tente de novo; se continuar, avise a equipe.
        </p>
        <Button type="button" onClick={reset}>
          Tentar novamente
        </Button>
      </Card>
    </div>
  );
}
