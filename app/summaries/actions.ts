"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export async function markReviewed(id: string) {
  await prisma.summary.update({ where: { id }, data: { status: "REVIEWED" } });
  revalidatePath("/summaries");
}
