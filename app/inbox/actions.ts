"use server";

import { revalidatePath } from "next/cache";
import { pollAndSummarize } from "@/lib/pipeline";

export async function pollNow() {
  const result = await pollAndSummarize();
  revalidatePath("/inbox");
  revalidatePath("/summaries");
  return result;
}
