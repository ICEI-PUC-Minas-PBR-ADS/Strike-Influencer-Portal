import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verificarAcessoDaRota } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma";

const CreateVideoSchema = z.object({
  title: z.string().trim().min(1).max(160),
  url: z.url({ protocol: /^https?$/ }).max(2048),
  description: z.string().trim().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const acesso = await verificarAcessoDaRota(request);
  if (acesso.resposta) return acesso.resposta;

  const formData = await request.formData();
  const parsed = CreateVideoSchema.safeParse({
    title: formData.get("title"),
    url: formData.get("url"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.redirect(new URL("/admin/videos?error=invalid", request.url), 303);
  }

  const last = await prisma.tutorialVideo.findFirst({ orderBy: { order: "desc" } });

  await prisma.tutorialVideo.create({
    data: {
      title: parsed.data.title,
      url: parsed.data.url,
      description: parsed.data.description,
      order: (last?.order ?? -1) + 1,
    },
  });

  return NextResponse.redirect(new URL("/admin/videos?ok=video-adicionado", request.url), 303);
}
