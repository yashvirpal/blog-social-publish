import { prisma } from "./db";
import { fetchUnreadNewsletterEmails, markEmailAsRead } from "./gmail";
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
 * Intended to run on a schedule (see lib/scheduler.ts) or via a manual
 * "Poll now" trigger.
 */
export async function pollAndSummarize(): Promise<PollResult> {
  const emails = await fetchUnreadNewsletterEmails();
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
      result.skippedDuplicates++;
      continue;
    }

    try {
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
            create: { textEn: summary.en, textHi: summary.hi },
          },
        },
      });

      await markEmailAsRead(email.gmailMessageId);
      result.stored++;
    } catch (error) {
      result.errors.push({
        gmailMessageId: email.gmailMessageId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return result;
}
