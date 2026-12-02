import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";
import { registrarAcao } from "@/lib/admin/auditLog";
import { rotuloDoNivel } from "@/lib/auth/adminRoles";
import { NivelAdminSchema } from "@/lib/auth/adminUsers";

/** O formulário manda só o nível ou só a situação; o que vier vazio fica como está. */
const AtualizarSchema = z.object({
  role: NivelAdminSchema.optional(),
  active: z.enum(["0", "1"]).optional(),
});

function voltar(request: NextRequest, msg: string) {
  return redirecionar(`/admin/users/admins?msg=${msg}`);
}

/** Muda o nível ou ativa/desativa outro administrador. Só o dono, e nunca em si mesmo. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const acesso = await verificarAcessoDaRota(request, "OWNER");
  if (acesso.resposta) return acesso.resposta;
  const { id } = await params;
  if (id === acesso.sessao.adminId) return voltar(request, "proprio");

  const formData = await request.formData();
  const parsed = AtualizarSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return voltar(request, "invalid");
  const { role, active } = parsed.data;

  const admin = await prisma.adminUser.findUnique({ where: { id } });
  if (!admin) return voltar(request, "invalid");

  const novoAtivo = active === undefined ? admin.active : active === "1";
  const novoNivel = role ?? admin.role;

  // Sempre sobra pelo menos um dono ativo: quem age aqui é dono e não pode
  // mexer no próprio acesso (bloqueio "proprio" acima).

  await prisma.adminUser.update({
    where: { id },
    data: {
      role: novoNivel,
      active: novoAtivo,
      // Desativar também encerra as sessões abertas dessa pessoa.
      ...(novoAtivo !== admin.active && !novoAtivo ? { sessionVersion: { increment: 1 } } : {}),
    },
  });

  if (novoAtivo !== admin.active) {
    await registrarAcao(acesso.sessao, novoAtivo ? "admin.ativado" : "admin.desativado", admin.name, admin.email);
  }
  if (novoNivel !== admin.role) {
    await registrarAcao(
      acesso.sessao,
      "admin.editado",
      admin.name,
      `nível de ${rotuloDoNivel(admin.role)} para ${rotuloDoNivel(novoNivel)}`,
    );
  }

  return voltar(request, "atualizado");
}
