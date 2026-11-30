/**
 * Envia o link de acesso sem deixar a falha do provedor de e-mail (Resend fora
 * do ar, chave inválida, variável ausente) virar erro 500 na tela de login.
 * A falha vai para o log do servidor, sem o e-mail da pessoa nem o link, e
 * quem chamou mostra uma mensagem amigável.
 *
 * Recebe o envio como função para ser testável sem rede nem banco.
 */
export async function tentarEnviarLink(
  enviar: () => Promise<void>,
  registrarErro: (mensagem: string, erro: unknown) => void = console.error,
): Promise<"enviado" | "falhou"> {
  try {
    await enviar();
    return "enviado";
  } catch (erro) {
    registrarErro("Falha ao enviar o link de acesso por e-mail:", erro instanceof Error ? erro.message : erro);
    return "falhou";
  }
}
