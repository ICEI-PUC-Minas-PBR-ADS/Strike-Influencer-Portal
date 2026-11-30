/**
 * Quem NÃO conta como clique num link curto (/l/[slug]): robôs de prévia de
 * link (o app busca a página para montar o cartão da conversa), buscadores e
 * ferramentas automáticas. Contar esses acessos infla os cliques e distorce a
 * conversão clique → pedido.
 *
 * Atenção ao que é GENTE e deve contar: o navegador interno do Instagram
 * ("... Instagram 300.0 ...") e do Facebook ("FBAN/FBIOS", "FBAV") abre a
 * página para uma pessoa que tocou no link — é o tráfego principal dos
 * influenciadores. O robô de prévia da Meta é o "facebookexternalhit"/"Facebot".
 * Pelo mesmo motivo ficam FORA da lista nomes de apps cujo navegador interno
 * leva o nome no User-Agent (Snapchat, Viber, TikTok, LinkedInApp...).
 *
 * Função pura e lista isolada, para testar sem servidor e ajustar num lugar só.
 */

/** Trechos de User-Agent de robôs conhecidos (comparação sem diferenciar maiúsculas). */
export const ROBOS_CONHECIDOS: readonly string[] = [
  // Prévias de link em apps de mensagem e redes sociais
  "whatsapp", // prévia do WhatsApp: "WhatsApp/2.23.20.0 A"
  "facebookexternalhit", // prévia de Facebook, Instagram e Messenger
  "facebot",
  "facebookcatalog",
  "meta-externalagent",
  "telegrambot",
  "slackbot", // inclui "Slackbot-LinkExpanding"
  "slack-imgproxy",
  "twitterbot",
  "discordbot",
  "linkedinbot",
  "pinterestbot",
  "skypeuripreview",
  "redditbot",
  "embedly",
  "iframely",
  "vkshare",
  "bitlybot",
  // Buscadores e rastreadores
  "googlebot",
  "google-inspectiontool",
  "googleother",
  "adsbot-google",
  "mediapartners-google",
  "bingbot",
  "bingpreview",
  "yandex",
  "baiduspider",
  "duckduckbot",
  "applebot",
  "petalbot",
  "ahrefsbot",
  "semrushbot",
  "mj12bot",
  "dotbot",
  "gptbot",
  "chatgpt-user",
  "claudebot",
  "perplexitybot",
  "bytespider",
  "amazonbot",
  "ccbot",
  // Ferramentas e bibliotecas HTTP
  "curl/",
  "wget/",
  "python-requests",
  "python-urllib",
  "aiohttp",
  "go-http-client",
  "okhttp",
  "java/",
  "apache-httpclient",
  "node-fetch",
  "axios/",
  "undici",
  "postmanruntime",
  "insomnia",
  "headlesschrome",
  "phantomjs",
  "lighthouse",
  "pingdom",
  "uptimerobot",
  "statuscake",
  "vercel-screenshot",
];

/**
 * Genéricos: a palavra isolada "bot", "crawler", "spider" ou "scraper", ou
 * terminada em "bot/"/"crawler/"/"spider/" (ex.: "AlgumBot/1.0"). Exige a
 * barra no segundo caso para não pegar celulares como "Cubot X30".
 */
const PADRAO_GENERICO = /\b(bot|crawler|spider|scraper)\b|(bot|crawler|spider)\//i;

/**
 * true quando o acesso não deve virar clique. Requisição HEAD (checagem de
 * link, sem pessoa olhando) e User-Agent ausente ou vazio também não contam.
 */
export function ehRoboOuPrevia(userAgent: string | null | undefined, metodo = "GET"): boolean {
  if (metodo.toUpperCase() === "HEAD") return true;
  const ua = (userAgent ?? "").trim();
  if (ua === "") return true;
  const minusculo = ua.toLowerCase();
  if (ROBOS_CONHECIDOS.some((trecho) => minusculo.includes(trecho))) return true;
  return PADRAO_GENERICO.test(ua);
}
