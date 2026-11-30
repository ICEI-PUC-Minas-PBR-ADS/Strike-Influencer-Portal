import { formatBRL } from "@/lib/shared/format";

interface MesDeComissao {
  key: string;
  label: string;
  commissionForMonth: number;
  paid: boolean;
}

function SeloDePagamento({ mes }: { mes: MesDeComissao }) {
  if (mes.commissionForMonth <= 0) return <span className="text-strike-muted">—</span>;
  return (
    <span
      className={
        mes.paid
          ? "rounded-full bg-strike-yellow/30 px-2 py-0.5 text-xs font-semibold text-strike-black"
          : "rounded-full bg-strike-border px-2 py-0.5 text-xs font-semibold text-strike-muted"
      }
    >
      {mes.paid ? "Pago" : "Pendente"}
    </span>
  );
}

/** Histórico de pagamentos do influenciador: tabela no desktop, lista no mobile (FE-07). */
export function CommissionHistory({ meses }: { meses: MesDeComissao[] }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-strike-border bg-strike-white md:block">
        <table className="w-full min-w-[420px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-strike-border text-left text-xs uppercase tracking-wide text-strike-muted">
              <th className="px-4 py-3">Mês</th>
              <th className="px-4 py-3">Comissão</th>
              <th className="px-4 py-3">Pagamento</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((mes) => (
              <tr key={mes.key} className="border-b border-strike-border last:border-0">
                <td className="px-4 py-3 font-medium">{mes.label}</td>
                <td className="px-4 py-3">{formatBRL(mes.commissionForMonth)}</td>
                <td className="px-4 py-3">
                  <SeloDePagamento mes={mes} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 md:hidden">
        {meses.map((mes) => (
          <div
            key={mes.key}
            className="flex items-center justify-between gap-3 rounded-lg border border-strike-border bg-strike-white px-4 py-3 text-sm"
          >
            <span className="font-medium">{mes.label}</span>
            <span className="flex items-center gap-2">
              {formatBRL(mes.commissionForMonth)}
              <SeloDePagamento mes={mes} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
