import { prisma } from "./db";
import { fetchMatchingNewsletterEmails, markEmailAsRead } from "./gmail";
import { getSummarizer } from "./summarizer";

export interface PollResult {
  fetched: number;
  stored: number;
  skippedDuplicates: number;
  errors: { gmailMessageId: string; message: string }[];
}

/**
 * Stage 1 + 2 of the pipeline: pull unread newsletter emails from Gmail,
 * store each as an EmailItem, summarize it (EN + HI), then mark it read.
 * Intended to run on a schedule (see instrumentation.ts) or via a manual
 * "Poll now" trigger.
 */
export async function pollAndSummarize(): Promise<PollResult> {
  console.log("[pipeline] poll started");

  const emails = await fetchMatchingNewsletterEmails();
  console.log(`[pipeline] fetched ${emails.length} matching email(s)`);

  const seen = new Set<string>();
  const summarizer = getSummarizer();

  const result: PollResult = { fetched: emails.length, stored: 0, skippedDuplicates: 0, errors: [] };

  for (const email of emails) {
    if (seen.has(email.gmailMessageId)) {
      result.skippedDuplicates++;
      continue;
    }
    seen.add(email.gmailMessageId);

    const existing = await prisma.emailItem.findUnique({ where: { gmailMessageId: email.gmailMessageId } });
    if (existing) {
      console.log(`[pipeline] skip (already ingested): "${email.subject}"`);
      result.skippedDuplicates++;
      continue;
    }

    try {
      console.log(`[pipeline] summarizing: "${email.subject}"`);
      const summary = await summarizer.summarize({ subject: email.subject, body: email.bodyText });

      await prisma.emailItem.create({
        data: {
          gmailMessageId: email.gmailMessageId,
          sourceId: email.sourceId,
          subject: email.subject,
          fromAddress: email.fromAddress,
          receivedAt: email.receivedAt,
          bodyText: email.bodyText,
          status: "SUMMARIZED",
          readAt: new Date(),
          summary: {
            create: { textEn: summary.en, textHi: summary.hi, mediaUrl: email.mediaUrl },
          },
        },
      });

      await markEmailAsRead(email.gmailMessageId);
      console.log(`[pipeline] stored + marked read: "${email.subject}"`);
      result.stored++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[pipeline] failed: "${email.subject}" — ${message}`);
      result.errors.push({ gmailMessageId: email.gmailMessageId, message });
    }
  }

  console.log(
    `[pipeline] poll finished — fetched ${result.fetched}, stored ${result.stored}, ` +
      `skipped ${result.skippedDuplicates}, errors ${result.errors.length}`
  );

  return result;
}
