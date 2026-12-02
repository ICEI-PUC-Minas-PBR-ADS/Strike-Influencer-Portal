import "server-only";
import { prisma } from "@/lib/prisma";
import type { SessaoAdmin } from "@/lib/auth/dal";

/** Ações registradas no histórico do admin. */
export type AcaoRegistrada =
  | "influenciador.criado"
  | "influenciador.aprovado"
  | "influenciador.recusado"
  | "influenciador.editado"
  | "influenciador.ativado"
  | "influenciador.desativado"
  | "influenciador.link_de_acesso"
  | "influenciador.comissao_alterada"
  | "admin.criado"
  | "admin.editado"
  | "admin.ativado"
  | "admin.desativado"
  | "admin.senha_redefinida"
  | "perfil.editado"
  | "perfil.senha_trocada"
  | "conteudo.registrado"
  | "conteudo.conferido"
  | "conteudo.conferencia_desfeita"
  | "conteudo.editado"
  | "conteudo.excluido"
  | "meta.padrao_alterada"
  | "meta.ajustada"
  | "prospect.criado"
  | "prospect.editado"
  | "prospect.etapa_alterada"
  | "prospect.excluido"
  | "prospect.convertido"
  | "demo.dados_carregados";

export const ROTULO_DA_ACAO: Record<AcaoRegistrada, string> = {
  "influenciador.criado": "Criou influenciador",
  "influenciador.aprovado": "Aprovou cadastro",
  "influenciador.recusado": "Recusou cadastro",
  "influenciador.editado": "Editou influenciador",
  "influenciador.ativado": "Ativou influenciador",
  "influenciador.desativado": "Desativou influenciador",
  "influenciador.link_de_acesso": "Gerou link de acesso para influenciador",
  "influenciador.comissao_alterada": "Alterou comissão de influenciador",
  "admin.criado": "Criou administrador",
  "admin.editado": "Editou administrador",
  "admin.ativado": "Ativou administrador",
  "admin.desativado": "Desativou administrador",
  "admin.senha_redefinida": "Redefiniu senha de administrador",
  "perfil.editado": "Editou o próprio perfil",
  "perfil.senha_trocada": "Trocou a própria senha",
  "conteudo.registrado": "Registrou conteúdo pelo influenciador",
  "conteudo.conferido": "Conferiu conteúdo",
  "conteudo.conferencia_desfeita": "Desfez conferência de conteúdo",
  "conteudo.editado": "Editou conteúdo",
  "conteudo.excluido": "Excluiu conteúdo",
  "meta.padrao_alterada": "Alterou a meta padrão",
  "meta.ajustada": "Ajustou meta de influenciador",
  "prospect.criado": "Cadastrou candidato na prospecção",
  "prospect.editado": "Editou candidato da prospecção",
  "prospect.etapa_alterada": "Mudou etapa de candidato",
  "prospect.excluido": "Excluiu candidato da prospecção",
  "prospect.convertido": "Cadastrou candidato como influenciador",
  "demo.dados_carregados": "Carregou dados de demonstração",
};

export function rotuloDaAcao(action: string): string {
  return (ROTULO_DA_ACAO as Record<string, string>)[action] ?? action;
}

/** Grava quem fez o quê. Nunca derruba a ação principal: falha aqui só vai para o log. */
export async function registrarAcao(
  sessao: SessaoAdmin,
  action: AcaoRegistrada,
  target?: string | null,
  details?: string | null,
): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: sessao.adminId,
        adminName: sessao.name,
        action,
        target: target?.slice(0, 200) ?? null,
        details: details?.slice(0, 500) ?? null,
      },
    });
  } catch (erro) {
    console.error("Falha ao registrar ação no histórico", erro);
  }
}
