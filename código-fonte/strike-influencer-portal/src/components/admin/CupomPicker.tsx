"use client";

import { type KeyboardEvent, useId, useState } from "react";

export interface OpcaoDeCupom {
  id: string;
  code: string;
  /** Desconto já por extenso (ex.: "5% de desconto"). */
  desconto: string;
}

type Aba = "nome" | "gerados";

/**
 * Seletor do cupom Yampi no cadastro de influenciador: busca pelo código,
 * duas abas ("Com nome" e "Gerados"), o desconto ao lado de cada código e um
 * resumo do escolhido. Envia o campo `yampiPromoId`, como o <select> antigo.
 * As opções fora da aba ou da busca só ficam escondidas: o rádio marcado
 * continua no formulário mesmo trocando de aba.
 */
export function CupomPicker({ comNome, gerados }: { comNome: OpcaoDeCupom[]; gerados: OpcaoDeCupom[] }) {
  const [aba, setAba] = useState<Aba>(comNome.length > 0 || gerados.length === 0 ? "nome" : "gerados");
  const [busca, setBusca] = useState("");
  const [escolhido, setEscolhido] = useState<OpcaoDeCupom | null>(null);
  const idBusca = useId();

  const termo = busca.trim().toLowerCase();
  const visivel = (c: OpcaoDeCupom, daAba: Aba) => daAba === aba && (!termo || c.code.toLowerCase().includes(termo));
  const quantosVisiveis = (aba === "nome" ? comNome : gerados).filter((c) => visivel(c, aba)).length;

  // Enter na busca não envia o cadastro pela metade.
  function semEnviar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") e.preventDefault();
  }

  const abas: { valor: Aba; rotulo: string; total: number }[] = [
    { valor: "nome", rotulo: "Com nome", total: comNome.length },
    { valor: "gerados", rotulo: "Gerados", total: gerados.length },
  ];

  return (
    <fieldset className="mb-4">
      <legend className="mb-1.5 block text-xs font-bold uppercase tracking-[0.1em] text-strike-black">Cupom Yampi</legend>

      <div className="mb-2 inline-flex overflow-hidden rounded-md border-[1.5px] border-strike-black" role="tablist" aria-label="Tipo de cupom">
        {abas.map((a, i) => (
          <button
            key={a.valor}
            type="button"
            role="tab"
            aria-selected={aba === a.valor}
            onClick={() => setAba(a.valor)}
            className={`min-h-11 px-3.5 text-[13px] font-bold uppercase tracking-wide ${i > 0 ? "border-l-[1.5px] border-strike-black" : ""} ${
              aba === a.valor ? "bg-strike-black text-strike-white" : "bg-strike-white text-strike-black"
            }`}
          >
            {`${a.rotulo} (${a.total})`}
          </button>
        ))}
      </div>

      <label htmlFor={idBusca} className="sr-only">
        Buscar cupom pelo código
      </label>
      <input
        id={idBusca}
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        onKeyDown={semEnviar}
        placeholder="Buscar pelo código"
        autoComplete="off"
        className="mb-2 min-h-12 w-full rounded-md border-[1.5px] border-[#cfcec8] bg-strike-white px-3.5 py-2.5 text-base outline-none focus:border-strike-black"
      />

      <div className="max-h-72 overflow-y-auto rounded-md border-[1.5px] border-[#cfcec8] bg-strike-white">
        {(["nome", "gerados"] as const).flatMap((daAba) =>
          (daAba === "nome" ? comNome : gerados).map((c) => (
            <label
              key={c.id}
              className={
                visivel(c, daAba)
                  ? "flex cursor-pointer items-center justify-between gap-3 border-b border-[#ecebe6] px-3.5 py-2.5 last:border-0 has-[:checked]:bg-strike-bone"
                  : "hidden"
              }
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="yampiPromoId"
                  value={c.id}
                  required
                  checked={escolhido?.id === c.id}
                  onChange={() => setEscolhido(c)}
                />
                <span className="font-bold uppercase tracking-wide">{c.code}</span>
              </span>
              <span className="text-sm text-strike-muted">{c.desconto}</span>
            </label>
          )),
        )}
        {quantosVisiveis === 0 && (
          <p className="px-3.5 py-4 text-sm text-strike-muted">
            {termo ? `Nenhum cupom com “${busca.trim()}” nesta aba.` : "Nenhum cupom nesta aba."}
          </p>
        )}
      </div>

      <p className="mt-2 text-sm" aria-live="polite">
        {escolhido ? (
          <>
            Cupom escolhido: <strong className="uppercase">{escolhido.code}</strong> · {escolhido.desconto}
          </>
        ) : (
          <span className="text-strike-muted">Nenhum cupom escolhido ainda.</span>
        )}
      </p>
    </fieldset>
  );
}
