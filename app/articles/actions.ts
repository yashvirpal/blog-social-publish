"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { publishArticle } from "@/lib/blog-publisher";
import type { TargetSite } from "@/app/generated/prisma/client";

export async function createArticle(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const targetSite = String(formData.get("targetSite") ?? "") as TargetSite;
  const summaryId = String(formData.get("summaryId") ?? "") || null;

  if (!title || !body) return;

  const article = await prisma.article.create({
    data: { title, body, targetSite, summaryId },
  });

  revalidatePath("/articles");
  redirect(`/articles/${article.id}`);
}

export async function updateArticle(id: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!title || !body) return;

  await prisma.article.update({ where: { id }, data: { title, body } });
  revalidatePath(`/articles/${id}`);
}

const VIDEO_PLATFORMS = ["INSTAGRAM", "YOUTUBE", "LINKEDIN"] as const;

export async function queueVideos(articleId: string) {
  const existing = await prisma.videoPost.findMany({ where: { articleId }, select: { platform: true } });
  const existingPlatforms = new Set(existing.map((v) => v.platform));

  const toCreate = VIDEO_PLATFORMS.filter((platform) => !existingPlatforms.has(platform));
  if (toCreate.length > 0) {
    await prisma.videoPost.createMany({
      data: toCreate.map((platform) => ({ articleId, platform })),
    });
  }

  revalidatePath(`/articles/${articleId}`);
  revalidatePath("/videos");
}

export async function publishArticleAction(id: string): Promise<{ ok: boolean; message: string }> {
  const article = await prisma.article.findUniqueOrThrow({ where: { id } });

  try {
    const { url } = await publishArticle(article);
    await prisma.article.update({
      where: { id },
      data: { status: "PUBLISHED", publishedUrl: url, publishedAt: new Date() },
    });
    revalidatePath(`/articles/${id}`);
    revalidatePath("/articles");
    return { ok: true, message: `Published: ${url}` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) };
  }
}
