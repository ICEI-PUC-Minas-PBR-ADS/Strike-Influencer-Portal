import { isDemoMode } from "@/lib/demo/demoMode";

/** Faixa no topo do admin avisando que o sistema está sem integração com a Yampi. */
export function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div className="bg-strike-yellow px-6 py-2 text-center text-xs font-semibold uppercase tracking-wide text-strike-black">
      Modo demonstração: sem integração com a Yampi. Cupons e senhas são cadastrados à mão e os
      pedidos não são sincronizados.
    </div>
  );
}
