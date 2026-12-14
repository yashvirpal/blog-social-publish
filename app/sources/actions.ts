"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export async function createSource(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const senderPattern = String(formData.get("senderPattern") ?? "").trim();
  const subjectPattern = String(formData.get("subjectPattern") ?? "").trim();
  if (!name) return;

  await prisma.source.create({
    data: {
      name,
      senderPattern: senderPattern || null,
      subjectPattern: subjectPattern || null,
    },
  });
  revalidatePath("/sources");
}

export async function toggleSource(id: string, enabled: boolean) {
  await prisma.source.update({ where: { id }, data: { enabled } });
  revalidatePath("/sources");
}

export async function deleteSource(id: string) {
  await prisma.source.delete({ where: { id } });
  revalidatePath("/sources");
}
