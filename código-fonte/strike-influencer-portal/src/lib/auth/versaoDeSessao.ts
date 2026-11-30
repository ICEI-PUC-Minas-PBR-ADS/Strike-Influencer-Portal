/**
 * Versão de sessão do influenciador (Influencer.sessionVersion), no mesmo
 * modelo do admin: o cookie carrega a versão do momento do login, e trocar a
 * senha sobe a versão no banco, o que invalida os cookies antigos de todos os
 * aparelhos na próxima requisição.
 *
 * Transição: cookies emitidos antes desta mudança não têm o campo "sv". Eles
 * valem como versão 1 (o valor inicial no banco), para ninguém ser deslogado
 * no deploy; deixam de valer na primeira troca de senha, como os demais.
 */
export function versaoDoCookie(sv: unknown): number | null {
  if (sv === undefined) return 1;
  if (typeof sv === "number" && Number.isInteger(sv) && sv >= 1) return sv;
  return null;
}

/** A sessão continua valendo enquanto a versão do cookie for a do banco. */
export function sessaoAindaValida(versaoNoCookie: number, versaoNoBanco: number): boolean {
  return versaoNoCookie === versaoNoBanco;
}
