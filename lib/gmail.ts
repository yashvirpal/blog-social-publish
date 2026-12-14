import { google } from "googleapis";
import { prisma } from "./db";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/userinfo.email",
];

function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

export function getGoogleAuthUrl(): string {
  const client = oauthClient();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
  });
}

export async function exchangeGoogleCode(code: string): Promise<void> {
  const client = oauthClient();
  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error(
      "No refresh token returned by Google. Revoke access at https://myaccount.google.com/permissions and reconnect so Google issues a fresh one."
    );
  }

  client.setCredentials(tokens);
  const oauth2 = google.oauth2({ auth: client, version: "v2" });
  const { data: userInfo } = await oauth2.userinfo.get();

  await prisma.googleAccount.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", refreshToken: tokens.refresh_token, email: userInfo.email },
    update: { refreshToken: tokens.refresh_token, email: userInfo.email },
  });
}

export async function isGoogleConnected(): Promise<{ connected: boolean; email?: string | null }> {
  const account = await prisma.googleAccount.findUnique({ where: { id: "singleton" } });
  return { connected: !!account, email: account?.email };
}

async function getAuthorizedClient() {
  const account = await prisma.googleAccount.findUnique({ where: { id: "singleton" } });
  if (!account) throw new Error("Gmail is not connected. Visit /settings to connect it.");

  const client = oauthClient();
  client.setCredentials({ refresh_token: account.refreshToken });
  return client;
}

export interface FetchedEmail {
  gmailMessageId: string;
  sourceId: string;
  subject: string;
  fromAddress: string;
  receivedAt: Date;
  bodyText: string;
  mediaUrl?: string;
}

interface MessagePart {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: MessagePart[] | null;
  headers?: { name?: string | null; value?: string | null }[] | null;
}

function findPartData(part: MessagePart, mimeType: string): string | undefined {
  if (part.mimeType === mimeType && part.body?.data) return part.body.data;
  for (const child of part.parts ?? []) {
    const found = findPartData(child, mimeType);
    if (found) return found;
  }
  return undefined;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"');
}

/**
 * Picks the first non-tracking-pixel <img> in the HTML — typically the
 * newsletter's hero image/diagram/GIF. Skips obvious tracking pixels
 * (1px, open-tracking beacons) rather than trying to find "the best" image.
 */
function extractImageUrl(html: string): string | undefined {
  const tags = html.match(/<img\b[^>]*>/gi) ?? [];

  for (const tag of tags) {
    const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    if (!src || !/^https?:\/\//i.test(src)) continue;

    const width = Number(tag.match(/\bwidth=["']?(\d+)/i)?.[1]);
    const height = Number(tag.match(/\bheight=["']?(\d+)/i)?.[1]);
    if ((width && width <= 20) || (height && height <= 20)) continue;
    if (/track|pixel|beacon|spacer|unsub|analytics|sentinelpro|open\.gif/i.test(src)) continue;

    return src;
  }

  return undefined;
}

/**
 * Prefers the HTML part over text/plain: most newsletter platforms (Substack,
 * NetLine, etc.) send a near-empty "view this in your browser/an HTML
 * client" plain-text alternative alongside the real HTML content — using
 * plain text first fed the summarizer that boilerplate instead of the
 * actual newsletter. Plain text is only used when there's no HTML part at all.
 */
function extractContent(payload: MessagePart | undefined): { bodyText: string; mediaUrl?: string } {
  if (!payload) return { bodyText: "" };

  const htmlData = findPartData(payload, "text/html") ?? payload.body?.data ?? undefined;
  if (htmlData) {
    const html = Buffer.from(htmlData, "base64").toString("utf8");
    return { bodyText: stripHtml(html), mediaUrl: extractImageUrl(html) };
  }

  const plainData = findPartData(payload, "text/plain");
  if (plainData) return { bodyText: Buffer.from(plainData, "base64").toString("utf8") };

  return { bodyText: "" };
}

function extractPayload<T extends { payload?: unknown }>(message: T) {
  return message.payload as MessagePart | undefined;
}

/**
 * Fetches Gmail messages matching any enabled Source's sender/subject
 * pattern, from the last 14 days. Deliberately does NOT filter by
 * is:unread — a newsletter the user already opened in Gmail (read, but
 * never processed by this app) should still be picked up. Dedup against
 * already-ingested mail happens in lib/pipeline.ts via gmailMessageId.
 * Does not mark anything as read — call markEmailAsRead per item once it
 * has been successfully stored/summarized.
 */
export async function fetchMatchingNewsletterEmails(): Promise<FetchedEmail[]> {
  const client = await getAuthorizedClient();
  const gmail = google.gmail({ version: "v1", auth: client });

  const sources = await prisma.source.findMany({ where: { enabled: true } });
  if (sources.length === 0) return [];

  const results: FetchedEmail[] = [];

  for (const source of sources) {
    const queryParts = ["newer_than:14d"];
    if (source.senderPattern) queryParts.push(`from:(${source.senderPattern})`);
    if (source.subjectPattern) queryParts.push(`subject:(${source.subjectPattern})`);

    const list = await gmail.users.messages.list({
      userId: "me",
      q: queryParts.join(" "),
      maxResults: 25,
    });

    for (const ref of list.data.messages ?? []) {
      if (!ref.id) continue;

      const { data: message } = await gmail.users.messages.get({
        userId: "me",
        id: ref.id,
        format: "full",
      });

      const payload = extractPayload(message);
      const headers = payload?.headers ?? [];
      const subject = headers.find((h) => h.name === "Subject")?.value ?? "(no subject)";
      const from = headers.find((h) => h.name === "From")?.value ?? "(unknown sender)";

      const { bodyText, mediaUrl } = extractContent(payload);

      results.push({
        gmailMessageId: ref.id,
        sourceId: source.id,
        subject,
        fromAddress: from,
        receivedAt: message.internalDate ? new Date(Number(message.internalDate)) : new Date(),
        bodyText,
        mediaUrl,
      });
    }
  }

  return results;
}

export async function markEmailAsRead(gmailMessageId: string): Promise<void> {
  const client = await getAuthorizedClient();
  const gmail = google.gmail({ version: "v1", auth: client });
  await gmail.users.messages.modify({
    userId: "me",
    id: gmailMessageId,
    requestBody: { removeLabelIds: ["UNREAD"] },
  });
}
