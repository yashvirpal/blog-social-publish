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
}

function decodeBody(payload: ReturnType<typeof extractPayload>): string {
  if (!payload) return "";

  if (payload.body?.data) {
    return Buffer.from(payload.body.data, "base64").toString("utf8");
  }

  const textPart = payload.parts?.find((p) => p.mimeType === "text/plain");
  if (textPart?.body?.data) {
    return Buffer.from(textPart.body.data, "base64").toString("utf8");
  }

  const htmlPart = payload.parts?.find((p) => p.mimeType === "text/html");
  if (htmlPart?.body?.data) {
    return Buffer.from(htmlPart.body.data, "base64")
      .toString("utf8")
      .replace(/<[^>]+>/g, " ");
  }

  return "";
}

function extractPayload<T extends { payload?: unknown }>(message: T) {
  return message.payload as
    | {
        body?: { data?: string | null };
        parts?: { mimeType?: string | null; body?: { data?: string | null } }[];
        headers?: { name?: string | null; value?: string | null }[];
      }
    | undefined;
}

/**
 * Fetches unread Gmail messages matching any enabled Source's sender/subject
 * pattern. Does not mark anything as read — call markEmailAsRead per item
 * once it has been successfully stored/summarized.
 */
export async function fetchUnreadNewsletterEmails(): Promise<FetchedEmail[]> {
  const client = await getAuthorizedClient();
  const gmail = google.gmail({ version: "v1", auth: client });

  const sources = await prisma.source.findMany({ where: { enabled: true } });
  if (sources.length === 0) return [];

  const results: FetchedEmail[] = [];

  for (const source of sources) {
    const queryParts = ["is:unread"];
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

      results.push({
        gmailMessageId: ref.id,
        sourceId: source.id,
        subject,
        fromAddress: from,
        receivedAt: message.internalDate ? new Date(Number(message.internalDate)) : new Date(),
        bodyText: decodeBody(payload),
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
