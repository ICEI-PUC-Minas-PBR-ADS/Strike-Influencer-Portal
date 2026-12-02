export interface SegmentoDeSituacao {
  key: string;
  rotulo: string;
  quantidade: number;
  /** Cor do segmento (token de situação). */
  cor: string;
}

/**
 * Parte do todo numa barra só: quantos estão em cada situação. Segmentos
 * separados por 2 px de fundo, pontas arredondadas, e a legenda logo abaixo
 * com a quantidade escrita, então a cor nunca carrega o número sozinha.
 */
export function StatusStackBar({ segmentos, rotuloDoTodo }: { segmentos: SegmentoDeSituacao[]; rotuloDoTodo: string }) {
  const total = segmentos.reduce((soma, s) => soma + s.quantidade, 0);
  const visiveis = segmentos.filter((s) => s.quantidade > 0);
  if (total === 0) return <p className="text-sm text-strike-muted">Ninguém ativo para acompanhar.</p>;
  const descricao = `${rotuloDoTodo}: ${visiveis.map((s) => `${s.quantidade} ${s.rotulo.toLowerCase()}`).join(", ")}`;
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px]" role="img" aria-label={descricao}>
        {visiveis.map((s, i) => (
          <div
            key={s.key}
            title={`${s.rotulo}: ${s.quantidade}`}
            className={`h-full ${i === 0 ? "rounded-l" : ""} ${i === visiveis.length - 1 ? "rounded-r" : ""}`}
            style={{ width: `${(s.quantidade / total) * 100}%`, background: s.cor, minWidth: 6 }}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {segmentos.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.cor }} />
            <span className="font-semibold tabular-nums">{s.quantidade}</span>
            <span className="text-strike-muted">{s.rotulo}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
