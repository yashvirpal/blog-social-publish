import Link from "next/link";
import { prisma } from "@/lib/db";
import { markReviewed } from "./actions";

export default async function SummariesPage() {
  const summaries = await prisma.summary.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { emailItem: true, article: true },
  });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-100">Summaries</h1>

      <ul className="mt-6 space-y-4">
        {summaries.map((summary) => (
          <li key={summary.id} className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-100">{summary.emailItem.subject}</p>
              <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-300">
                {summary.status}
              </span>
            </div>

            {summary.mediaUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- arbitrary external newsletter image, not a known domain
              <img
                src={summary.mediaUrl}
                alt=""
                className="mt-2 max-h-64 w-full rounded-md border border-gray-800 object-contain"
              />
            )}

            <p className="mt-2 whitespace-pre-line text-sm text-gray-300">{summary.textEn}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-500" lang="hi">
              {summary.textHi}
            </p>

            <div className="mt-3 flex items-center gap-4">
              {summary.status === "NEW" && (
                <form
                  action={async () => {
                    "use server";
                    await markReviewed(summary.id);
                  }}
                >
                  <button type="submit" className="text-xs font-medium text-gray-300 hover:text-gray-100">
                    Mark reviewed
                  </button>
                </form>
              )}
              {summary.article ? (
                <Link href={`/articles/${summary.article.id}`} className="text-xs font-medium text-blue-400 hover:text-blue-300">
                  View article
                </Link>
              ) : (
                <Link href={`/articles/new?summaryId=${summary.id}`} className="text-xs font-medium text-blue-400 hover:text-blue-300">
                  Write article
                </Link>
              )}
            </div>
          </li>
        ))}
        {summaries.length === 0 && (
          <p className="text-sm text-gray-500">No summaries yet — poll the Inbox first.</p>
        )}
      </ul>
    </div>
  );
}
