import { prisma } from "@/lib/db";
import PollButton from "./poll-button";

export default async function InboxPage() {
  const emails = await prisma.emailItem.findMany({
    orderBy: { receivedAt: "desc" },
    take: 50,
    include: { source: true, summary: true },
  });

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-100">Inbox</h1>
        <PollButton />
      </div>

      <ul className="mt-6 space-y-2">
        {emails.map((email) => (
          <li key={email.id} className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-100">{email.subject}</p>
              <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-300">
                {email.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              {email.fromAddress} · {email.source?.name ?? "unknown source"} ·{" "}
              {email.receivedAt.toLocaleString()}
            </p>
          </li>
        ))}
        {emails.length === 0 && (
          <p className="text-sm text-gray-500">
            No emails yet. Connect Gmail in Settings, add a Source, then Poll now.
          </p>
        )}
      </ul>
    </div>
  );
}
