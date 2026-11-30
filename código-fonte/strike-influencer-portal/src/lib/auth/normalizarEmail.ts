/**
 * Forma canônica de e-mail no portal: sem espaços nas bordas e em minúsculas.
 *
 * É a ÚNICA regra de normalização: toda gravação (inscrição, cadastro e edição
 * no admin) e toda busca (login por senha, pedido de link de acesso) passam
 * por aqui, e o banco garante a mesma forma com a restrição
 * "Influencer_email_normalizado" (ver prisma/migrations e
 * scripts/sql/normalizar-emails-*.sql). Assim "Ana@X.com " e "ana@x.com" são
 * o mesmo cadastro.
 *
 * Função pura, sem dependências, para ser testada sem banco.
 */
export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Versão para `z.preprocess`: normaliza quando o valor é texto e devolve o
 * resto como veio, para o schema reclamar do tipo errado normalmente.
 */
export function normalizarEntradaDeEmail(valor: unknown): unknown {
  return typeof valor === "string" ? normalizarEmail(valor) : valor;
}

/**
 * Agrupa os e-mails que passariam a ser iguais depois da normalização.
 * Devolve só os grupos com mais de um e-mail original (as colisões), na
 * ordem em que aparecem. Usado para listar duplicatas em vez de mesclar.
 */
export function encontrarColisoesDeEmail(emails: readonly string[]): string[][] {
  const grupos = new Map<string, string[]>();
  for (const email of emails) {
    const chave = normalizarEmail(email);
    const grupo = grupos.get(chave);
    if (grupo) grupo.push(email);
    else grupos.set(chave, [email]);
  }
  return [...grupos.values()].filter((grupo) => grupo.length > 1);
}
