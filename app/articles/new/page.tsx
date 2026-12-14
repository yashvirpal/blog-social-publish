import { prisma } from "@/lib/db";
import { createArticle } from "../actions";

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ summaryId?: string }>;
}) {
  const { summaryId } = await searchParams;
  const summary = summaryId
    ? await prisma.summary.findUnique({ where: { id: summaryId }, include: { emailItem: true } })
    : null;

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-100">New article</h1>

      {summary && (
        <div className="mt-4 rounded-lg border border-gray-800 bg-gray-900 p-4 text-sm text-gray-400">
          <p className="font-medium text-gray-100">From summary: {summary.emailItem.subject}</p>
          <p className="mt-1">{summary.textEn}</p>
        </div>
      )}

      <form action={createArticle} className="mt-6 space-y-4 rounded-lg border border-gray-800 bg-gray-900 p-5">
        {summary && <input type="hidden" name="summaryId" value={summary.id} />}

        <div>
          <label className="text-sm font-medium text-gray-300">Title</label>
          <input
            name="title"
            required
            defaultValue={summary ? summary.emailItem.subject : ""}
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-300">Body</label>
          <textarea
            name="body"
            required
            rows={12}
            defaultValue={summary ? summary.textEn : ""}
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm font-mono text-gray-100"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-300">Publish to</label>
          <select
            name="targetSite"
            required
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100"
          >
            <option value="YASHVIRPAL_COM">yashvirpal.com</option>
            <option value="THECREATIVECODERS_COM">thecreativecoders.com</option>
          </select>
        </div>

        <button type="submit" className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white">
          Save draft
        </button>
      </form>
    </div>
  );
}
