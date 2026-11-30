import type { NextConfig } from "next";

/** Cabeçalhos de segurança aplicados a todas as respostas. */
const CABECALHOS_DE_SEGURANCA = [
  // O navegador não tenta adivinhar o tipo do conteúdo.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // O site não pode ser embutido em iframe de outro domínio (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Links de saída (ex.: posts dos influenciadores) não levam a URL interna completa.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nenhuma tela usa câmera, microfone ou localização.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Não anuncia a stack no cabeçalho X-Powered-By.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: CABECALHOS_DE_SEGURANCA }];
  },
};

export default nextConfig;
