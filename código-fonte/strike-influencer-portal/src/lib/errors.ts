import { NextResponse, type NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";

/**
 * Erros tipados do domínio (AR-03). Os serviços LANÇAM estes erros; as rotas
 * os traduzem numa resposta única via mapErrorToResponse. O `codigo` é curto
 * e estável (vira `?error=<codigo>` nas telas ou o corpo JSON); a `mensagem`
 * é para o log, nunca para o usuário.
 */
export class AppError extends Error {
  constructor(
    mensagem: string,
    public readonly codigo: string,
    public readonly status: number = 400,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}

/** Entrada do usuário não passou na validação. */
export class ValidationError extends AppError {
  constructor(mensagem = "Entrada inválida", codigo = "invalid") {
    super(mensagem, codigo, 400);
  }
}

/** O registro pedido não existe (ou não está num estado que permita a ação). */
export class NotFoundError extends AppError {
  constructor(mensagem = "Registro não encontrado", codigo = "nao-encontrado") {
    super(mensagem, codigo, 404);
  }
}

/** A ação viola uma regra de negócio (ex.: cupom já mapeado). */
export class BusinessRuleError extends AppError {
  constructor(mensagem: string, codigo: string) {
    super(mensagem, codigo, 409);
  }
}

/** Uma integração externa (Yampi, Shopify, e-mail) falhou. */
export class IntegrationError extends AppError {
  constructor(mensagem: string, codigo = "integracao") {
    super(mensagem, codigo, 502);
  }
}

/**
 * Tradução única de erro → resposta HTTP, usada pelas rotas (AR-03).
 * Com `destinoDoErro`, um AppError vira 303 para a URL construída a partir do
 * código (o padrão das telas com formulário); sem, vira JSON com o status do
 * erro. Erro desconhecido NUNCA vaza detalhe: loga e responde 500 genérico.
 */
export function mapErrorToResponse(
  erro: unknown,
  request: NextRequest,
  destinoDoErro?: (codigo: string) => string,
): NextResponse {
  if (erro instanceof AppError) {
    if (destinoDoErro) {
      return redirecionar(destinoDoErro(erro.codigo));
    }
    return NextResponse.json({ error: erro.codigo }, { status: erro.status });
  }
  console.error("Erro não tratado na rota:", erro);
  return NextResponse.json({ error: "Erro interno" }, { status: 500 });
}
