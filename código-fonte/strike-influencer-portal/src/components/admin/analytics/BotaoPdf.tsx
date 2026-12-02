"use client";

/**
 * "Exportar PDF" das Análises: abre a impressão do navegador, onde "Salvar como
 * PDF" gera o relatório. O layout de impressão (globals.css, @media print) tira
 * a barra do topo, os filtros e os botões, e mostra a tabela completa.
 */
export function BotaoPdf({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 9V3h12v6" />
        <rect x="6" y="14" width="12" height="7" />
        <path d="M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2" />
      </svg>
      Exportar PDF
    </button>
  );
}
