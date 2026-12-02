"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Feedback de resultado de ação (FE-04). As rotas de mutação redirecionam com
 * ?ok=<código> (ou ?erro=<código>); o texto NUNCA vem da URL — só códigos
 * conhecidos deste mapa viram mensagem, o resto cai na genérica. Depois de
 * exibir, o parâmetro é removido com router.replace para o toast não voltar
 * em refresh ou no botão Voltar.
 */
const MENSAGENS_OK: Record<string, string> = {
  "influenciador-ativado": "Influenciador ativado.",
  "influenciador-desativado": "Influenciador desativado.",
  "influenciador-aprovado": "Influenciador aprovado.",
  "influenciador-aprovado-sem-email":
    "Influenciador aprovado, mas o e-mail de acesso falhou — envie o link manualmente.",
  "inscricao-recusada": "Inscrição recusada.",
  "influenciador-criado": "Influenciador cadastrado.",
  "influenciador-salvo": "Alterações salvas.",
  "envio-criado": "Envio registrado.",
  "envio-salvo": "Envio atualizado.",
  "envio-excluido": "Envio excluído.",
  "observacao-salva": "Observação salva.",
  "video-adicionado": "Vídeo adicionado.",
  "video-removido": "Vídeo removido.",
  "conteudo-registrado": "Conteúdo registrado. Ele será conferido pela equipe.",
  "conteudo-excluido": "Conteúdo excluído.",
  "conteudo-conferido": "Conteúdo marcado como conferido.",
  "conferencia-desfeita": "Conferência desfeita.",
  "conteudo-salvo": "Conteúdo atualizado.",
  "conteudo-registrado-equipe": "Conteúdo registrado e já conferido.",
  "conteudo-salvo-conferido": "Conteúdo atualizado e marcado como conferido.",
  "meta-padrao-salva": "Meta padrão salva. Vale a partir deste mês.",
  "meta-ajustada": "Meta do influenciador salva. Vale a partir deste mês.",
  "comissao-alterada": "Comissão do influenciador salva. Vale a partir deste mês.",
  "candidato-criado": "Candidato cadastrado na prospecção.",
  "candidato-salvo": "Candidato atualizado.",
  "candidato-excluido": "Candidato excluído.",
  "pagamento-registrado": "Pagamento de comissão registrado.",
  "pagamento-desfeito": "Registro de pagamento desfeito.",
  "link-criado": "Link gerado.",
};

const MENSAGENS_ERRO: Record<string, string> = {
  "sem-permissao": "Seu nível de acesso não permite essa ação.",
};

const GENERICA_OK = "Ação concluída.";
const GENERICA_ERRO = "Não foi possível concluir a ação.";

interface Aviso {
  codigo: string;
  tipo: "ok" | "erro";
  texto: string;
}

export function Toast() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const ok = searchParams.get("ok");
  const erro = searchParams.get("erro");
  const codigo = ok ?? erro;

  // Estado derivado ajustado DURANTE o render (padrão do React para reagir a
  // mudança de prop sem setState síncrono em efeito): a mensagem sobrevive à
  // limpeza da URL e some só no timer ou no botão de fechar.
  const [aviso, setAviso] = useState<Aviso | null>(null);
  if (codigo && aviso?.codigo !== codigo) {
    setAviso({
      codigo,
      tipo: ok ? "ok" : "erro",
      texto: ok ? (MENSAGENS_OK[ok] ?? GENERICA_OK) : (MENSAGENS_ERRO[codigo] ?? GENERICA_ERRO),
    });
  }

  // Remove só os parâmetros do toast, preservando filtros (month, status, q…).
  useEffect(() => {
    if (!codigo) return;
    const limpos = new URLSearchParams(searchParams.toString());
    limpos.delete("ok");
    limpos.delete("erro");
    router.replace(limpos.size > 0 ? `${pathname}?${limpos}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo]);

  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(timer);
  }, [aviso]);

  if (!aviso) return null;

  return (
    <div
      role={aviso.tipo === "ok" ? "status" : "alert"}
      className={`fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${
        aviso.tipo === "ok" ? "bg-strike-black text-strike-white" : "bg-strike-danger text-strike-white"
      }`}
    >
      <span>{aviso.texto}</span>
      <button
        type="button"
        aria-label="Fechar aviso"
        title="Fechar aviso"
        className="text-lg leading-none text-white/70 hover:text-white"
        onClick={() => setAviso(null)}
      >
        ×
      </button>
    </div>
  );
}
