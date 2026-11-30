import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ehRoboOuPrevia } from "@/lib/links/robos";

/** Pessoas de verdade: estes acessos TÊM de contar como clique. */
const PESSOAS: [string, string][] = [
  [
    "Chrome no Android",
    "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Safari no iPhone",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1",
  ],
  [
    "navegador interno do Instagram (iPhone)",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 345.0.0.32.97 (iPhone15,3; iOS 17_5; pt_BR; pt; scale=3.00; 1290x2796; 634108168)",
  ],
  [
    "navegador interno do Instagram (Android)",
    "Mozilla/5.0 (Linux; Android 13; moto g84 5G Build/T2TC33.25; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.6613.127 Mobile Safari/537.36 Instagram 348.0.0.40.109 Android (33/13; 400dpi; 1080x2400; motorola; moto g84 5G; bangkk; qcom; pt_BR; 636451143)",
  ],
  [
    "navegador interno do Facebook",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/476.0.0.49.109;FBBV/628888888;FBDV/iPhone15,3;FBMD/iPhone;FBSN/iOS;FBSV/17.5;FBSS/3;FBID/phone;FBLC/pt_BR;FBOP/5]",
  ],
  [
    "navegador interno do TikTok",
    "Mozilla/5.0 (Linux; Android 12; SM-A325M Build/SP1A.210812.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/127.0.6533.103 Mobile Safari/537.36 trill_360204 BytedanceWebview/d8a21c6",
  ],
  [
    "celular Cubot (contém 'bot' no nome)",
    "Mozilla/5.0 (Linux; Android 11; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  ],
  [
    "Firefox no Windows",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:131.0) Gecko/20100101 Firefox/131.0",
  ],
];

/** Robôs e prévias: estes NÃO podem contar. */
const ROBOS: [string, string][] = [
  ["prévia do WhatsApp", "WhatsApp/2.23.20.0 A"],
  ["prévia do Facebook/Instagram", "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"],
  ["Facebot", "Facebot"],
  ["prévia do Telegram", "TelegramBot (like TwitterBot)"],
  ["prévia do Slack", "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"],
  ["Twitterbot", "Twitterbot/1.0"],
  ["Discordbot", "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)"],
  ["LinkedInBot", "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)"],
  ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"],
  ["Bingbot", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"],
  ["curl", "curl/8.5.0"],
  ["python-requests", "python-requests/2.32.3"],
  ["Chrome sem interface", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/129.0.0.0 Safari/537.36"],
  ["rastreador genérico com 'Bot/'", "Mozilla/5.0 (compatible; AlgumBot/1.0; +https://exemplo.com)"],
  ["rastreador genérico 'crawler'", "exemplo crawler v2"],
];

describe("ehRoboOuPrevia: pessoas contam", () => {
  it.each(PESSOAS)("%s", (_nome, ua) => {
    expect(ehRoboOuPrevia(ua, "GET")).toBe(false);
  });
});

describe("ehRoboOuPrevia: robôs e prévias não contam", () => {
  it.each(ROBOS)("%s", (_nome, ua) => {
    expect(ehRoboOuPrevia(ua, "GET")).toBe(true);
  });
});

describe("ehRoboOuPrevia: método e User-Agent ausente", () => {
  const chrome = PESSOAS[0][1];

  it("HEAD não conta, mesmo de navegador", () => {
    expect(ehRoboOuPrevia(chrome, "HEAD")).toBe(true);
    expect(ehRoboOuPrevia(chrome, "head")).toBe(true);
  });

  it("User-Agent ausente ou vazio não conta", () => {
    expect(ehRoboOuPrevia(null)).toBe(true);
    expect(ehRoboOuPrevia(undefined)).toBe(true);
    expect(ehRoboOuPrevia("   ")).toBe(true);
  });

  it("método padrão é GET", () => {
    expect(ehRoboOuPrevia(chrome)).toBe(false);
  });
});

describe("rota /l/[slug]", () => {
  const rota = readFileSync(join(process.cwd(), "src", "app", "l", "[slug]", "route.ts"), "utf-8");

  it("grava o clique em after(), não em promessa solta", () => {
    expect(rota).toContain("after(");
    expect(rota).not.toContain(".catch((err");
  });

  it("filtra robôs antes de gravar", () => {
    expect(rota).toContain("ehRoboOuPrevia(");
  });
});
