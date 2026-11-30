/**
 * As rotas /api/shopify/oauth/* são um utilitário de configuração, usado UMA
 * vez para obter o token permanente do Shopify (ver README). A página de
 * retorno exibe o token na tela, então elas ficam DESLIGADAS fora do
 * ambiente de desenvolvimento, a menos que ENABLE_SHOPIFY_OAUTH=true.
 *
 * Para usar em produção: cadastrar ENABLE_SHOPIFY_OAUTH=true na Vercel,
 * publicar, fazer o fluxo, e REMOVER a variável (novo deploy) em seguida.
 */
export function oauthShopifyHabilitado(
  env: { ENABLE_SHOPIFY_OAUTH?: string; NODE_ENV?: string } = process.env,
): boolean {
  if (env.ENABLE_SHOPIFY_OAUTH?.trim().toLowerCase() === "true") return true;
  return env.NODE_ENV === "development";
}
