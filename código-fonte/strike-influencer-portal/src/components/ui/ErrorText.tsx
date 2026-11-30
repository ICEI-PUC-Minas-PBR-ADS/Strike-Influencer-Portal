import type { ReactNode } from "react";

/** Mensagem de erro de formulário. role="alert" faz o leitor de tela anunciar
 * ao aparecer; o id permite ligar um campo via aria-describedby. */
export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mb-3 text-sm font-medium text-strike-danger">
      {children}
    </p>
  );
}
