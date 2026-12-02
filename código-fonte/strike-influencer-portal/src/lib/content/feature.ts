/**
 * Registro de conteúdo pelo próprio influenciador (menu "Conteúdos" do
 * painel). OCULTO por padrão desde 16/10/2026, a pedido da Strike: enquanto
 * isso a equipe registra os conteúdos em nome do influenciador, em
 * /admin/content/new, e eles seguem contando na pontuação e nas metas.
 *
 * Para voltar a mostrar ao influenciador: INFLUENCER_CONTENT_ENABLED=true na
 * Vercel e um novo deploy. Nada é apagado enquanto está oculto.
 */
export function conteudoDoInfluenciadorAtivo(): boolean {
  return process.env.INFLUENCER_CONTENT_ENABLED === "true";
}
