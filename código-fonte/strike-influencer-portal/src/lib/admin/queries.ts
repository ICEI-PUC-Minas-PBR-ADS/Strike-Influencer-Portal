import "server-only";
import { prisma } from "@/lib/prisma";

/** Administradores e as últimas 50 ações do histórico, para /admin/users/admins. */
export async function getAdminsAndAuditLog() {
  const [admins, historico] = await Promise.all([
    prisma.adminUser.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
    prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return { admins, historico };
}
