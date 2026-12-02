import { redirecionar } from "@/lib/shared/redirecionar";
import { deleteAdminSession } from "@/lib/auth/session";

export async function POST() {
  await deleteAdminSession();
  return redirecionar("/admin/login");
}
