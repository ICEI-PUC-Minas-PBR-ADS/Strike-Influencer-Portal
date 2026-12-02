import "server-only";

const BASE_URL = "https://api.bestfy.io";
const TEMPO_LIMITE_MS = 8000;

/** Busca uma venda completa na API da Bestfy (GET /transaction/{id}). Lança erro se a chave faltar ou a API falhar. */
export async function buscarTransacaoBestfy(transactionId: string): Promise<unknown> {
  const apiKey = process.env.BESTFY_API_KEY;
  if (!apiKey) throw new Error("Missing required env var: BESTFY_API_KEY");

  const resposta = await fetch(`${BASE_URL}/transaction/${encodeURIComponent(transactionId)}`, {
    headers: { "x-api-key": apiKey, "User-Agent": "strike-influencer-portal", Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!resposta.ok) {
    throw new Error(`Bestfy API error ${resposta.status} em /transaction/{id}`);
  }
  return resposta.json();
}
