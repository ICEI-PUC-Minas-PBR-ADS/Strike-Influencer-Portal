import type { CheckoutProvider } from "@/lib/checkout/types";
import { demoCheckout } from "@/lib/checkout/demo";
import { yampiCheckout } from "@/lib/checkout/yampi";

const YAMPI_ENV_VARS = ["YAMPI_ALIAS", "YAMPI_USER_TOKEN", "YAMPI_SECRET_KEY"] as const;

/**
 * ÚNICO ponto que decide entre a Yampi e a demonstração (AR-04): demo = ausência
 * das credenciais da Yampi. Sem chave própria de "modo demo", não tem como ficar
 * ligado por engano quando as credenciais chegarem. Lido a cada chamada, e não
 * na carga do módulo, para a Vercel refletir uma variável nova no próximo
 * deploy sem depender da ordem de importação.
 */
export function getCheckoutProvider(): CheckoutProvider {
  const configured = YAMPI_ENV_VARS.every((name) => Boolean(process.env[name]));
  return configured ? yampiCheckout : demoCheckout;
}

/** Verdadeiro quando não há checkout real ligado — telas e rotas adaptam o fluxo. */
export function isDemoMode(): boolean {
  return getCheckoutProvider().kind === "demo";
}
