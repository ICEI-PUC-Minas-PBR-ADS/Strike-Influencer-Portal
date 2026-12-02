import { redirecionar } from "@/lib/shared/redirecionar";
import { deleteInfluencerSession } from "@/lib/auth/session";

export async function POST() {
  await deleteInfluencerSession();
  return redirecionar("/login");
}
