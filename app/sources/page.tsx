import { prisma } from "@/lib/db";
import { createSource, toggleSource, deleteSource } from "./actions";

export default async function SourcesPage() {
  const sources = await prisma.source.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-100">Sources</h1>
      <p className="mt-1 text-sm text-gray-400">
        Newsletter senders/subjects to match when polling Gmail (e.g. Hacker News
        Daily, TLDR).
      </p>

      <form action={createSource} className="mt-6 space-y-3 rounded-lg border border-gray-800 bg-gray-900 p-5">
        <div>
          <label className="text-sm font-medium text-gray-300">Name</label>
          <input
            name="name"
            required
            placeholder="Hacker News Daily"
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-300">Sender match (Gmail from: query)</label>
          <input
            name="senderPattern"
            placeholder="digest@hckrnews.com"
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-300">
            Subject must also contain (optional — leave blank unless every email from this
            sender needs filtering further; this is AND-ed with the sender match, so it must
            appear in every subject line or nothing will match)
          </label>
          <input
            name="subjectPattern"
            placeholder="e.g. Daily Digest (not the newsletter's name)"
            className="mt-1 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 placeholder-gray-500"
          />
        </div>
        <button type="submit" className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white">
          Add source
        </button>
      </form>

      <ul className="mt-6 space-y-2">
        {sources.map((source) => (
          <li
            key={source.id}
            className="flex items-center justify-between rounded-lg border border-gray-800 bg-gray-900 p-4"
          >
            <div>
              <p className="text-sm font-medium text-gray-100">{source.name}</p>
              <p className="text-xs text-gray-500">
                {source.senderPattern && <>from: {source.senderPattern} </>}
                {source.subjectPattern && <>subject: {source.subjectPattern}</>}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <form
                action={async () => {
                  "use server";
                  await toggleSource(source.id, !source.enabled);
                }}
              >
                <button type="submit" className="text-xs font-medium text-gray-300 hover:text-gray-100">
                  {source.enabled ? "Disable" : "Enable"}
                </button>
              </form>
              <form
                action={async () => {
                  "use server";
                  await deleteSource(source.id);
                }}
              >
                <button type="submit" className="text-xs font-medium text-red-400 hover:text-red-300">
                  Delete
                </button>
              </form>
            </div>
          </li>
        ))}
        {sources.length === 0 && (
          <p className="text-sm text-gray-500">No sources yet — add one above.</p>
        )}
      </ul>
    </div>
  );
}
