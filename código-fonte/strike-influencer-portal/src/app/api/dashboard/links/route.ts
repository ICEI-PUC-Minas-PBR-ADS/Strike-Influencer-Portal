import { NextRequest } from "next/server";
import { redirecionar } from "@/lib/shared/redirecionar";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { verifyInfluencerSession } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";

const CreateLinkSchema = z.object({ productId: z.string().trim().min(1) });

export async function POST(request: NextRequest) {
  const session = await verifyInfluencerSession();

  const formData = await request.formData();
  const parsed = CreateLinkSchema.safeParse({ productId: formData.get("productId") });

  if (!parsed.success) {
    return redirecionar("/dashboard/links?error=1");
  }

  const influencer = await prisma.influencer.findUniqueOrThrow({
    where: { id: session.influencerId },
    include: { coupon: true },
  });

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product) {
    return redirecionar("/dashboard/links?error=1");
  }

  const slug = randomBytes(6).toString("base64url");
  const utmSource = influencer.coupon?.code.toLowerCase() ?? "influencer";

  await prisma.utmLink.create({
    data: {
      slug,
      influencerId: influencer.id,
      productId: product.id,
      utmSource,
      utmMedium: "influencer",
      utmCampaign: product.handle,
    },
  });

  return redirecionar("/dashboard/links?ok=link-criado");
}
