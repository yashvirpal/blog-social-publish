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
      <h1 className="text-2xl font-semibold text-gray-900">New article</h1>

      {summary && (
        <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-600">
          <p className="font-medium text-gray-900">From summary: {summary.emailItem.subject}</p>
          <p className="mt-1">{summary.textEn}</p>
        </div>
      )}

      <form action={createArticle} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
        {summary && <input type="hidden" name="summaryId" value={summary.id} />}

        <div>
          <label className="text-sm font-medium text-gray-700">Title</label>
          <input
            name="title"
            required
            defaultValue={summary ? summary.emailItem.subject : ""}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Body</label>
          <textarea
            name="body"
            required
            rows={12}
            defaultValue={summary ? summary.textEn : ""}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Publish to</label>
          <select
            name="targetSite"
            required
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="YASHVIRPAL_COM">yashvirpal.com</option>
            <option value="THECREATIVECODERS_COM">thecreativecoders.com</option>
          </select>
        </div>

        <button type="submit" className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white">
          Save draft
        </button>
      </form>
    </div>
  );
}
