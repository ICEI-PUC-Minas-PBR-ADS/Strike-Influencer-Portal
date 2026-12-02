"use client";

import { useState } from "react";

const BOTAO_PRINCIPAL =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md bg-strike-yellow px-5 text-sm font-bold uppercase tracking-wide text-strike-night hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";
const BOTAO_CONTORNO =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border-2 border-strike-black px-4 text-xs font-bold uppercase tracking-wide hover:bg-strike-black hover:text-strike-white";

/**
 * "Gerar link de acesso" na tela do influenciador: a equipe gera um link de uso
 * único (ver lib/auth/linkDeAcessoAdmin.ts) e copia a mensagem pronta para mandar
 * pelo WhatsApp. O link aparece só aqui, na tela de quem gerou; não vai para a URL.
 */
export function GerarLinkDeAcesso({ influencerId, nome }: { influencerId: string; nome: string }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<"link" | "mensagem" | null>(null);

  const primeiroNome = nome.trim().split(/\s+/)[0] ?? "";
  const mensagem = link
    ? `Oi, ${primeiroNome}! Este é o seu acesso ao portal de influenciadores da Strike: ${link}\n\n` +
      "O link vale por 3 dias e funciona uma vez só. Depois de entrar, crie a sua senha no menu Senha para os próximos acessos."
    : "";

  async function gerar() {
    setGerando(true);
    setErro(false);
    setCopiado(null);
    try {
      const resposta = await fetch(`/api/admin/influencers/${influencerId}/access-link`, { method: "POST" });
      const dados = resposta.ok ? ((await resposta.json()) as { link?: string }) : null;
      if (!dados?.link) throw new Error("sem link");
      setLink(dados.link);
    } catch {
      setErro(true);
    } finally {
      setGerando(false);
    }
  }

  async function copiar(qual: "link" | "mensagem") {
    const texto = qual === "link" ? link : mensagem;
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
    } catch {
      setCopiado(null);
    }
  }

  return (
    <div>
      <p className="mb-3 text-sm text-strike-muted">
        {`Link para ${primeiroNome || "o influenciador"} entrar no painel sem senha. Vale por 3 dias e funciona uma vez; gerar outro cancela o anterior.`}
      </p>
      <button type="button" onClick={gerar} disabled={gerando} className={BOTAO_PRINCIPAL}>
        {gerando ? "Gerando…" : link ? "Gerar outro link" : "Gerar link de acesso"}
      </button>
      {erro && (
        <p role="alert" className="mt-3 text-sm text-strike-danger">
          Não foi possível gerar o link. Recarregue a página e tente de novo.
        </p>
      )}
      {link && (
        <div className="mt-4 space-y-3">
          <input
            readOnly
            value={link}
            aria-label="Link de acesso"
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-md border-[1.5px] border-[#cfcec8] bg-strike-bg px-3 py-2.5 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => copiar("mensagem")} className={BOTAO_CONTORNO}>
              {copiado === "mensagem" ? "Mensagem copiada ✓" : "Copiar mensagem para o WhatsApp"}
            </button>
            <button type="button" onClick={() => copiar("link")} className={BOTAO_CONTORNO}>
              {copiado === "link" ? "Link copiado ✓" : "Copiar só o link"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
