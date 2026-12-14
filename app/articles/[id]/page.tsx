import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { updateArticle, queueVideos } from "../actions";
import PublishButton from "./publish-button";

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const article = await prisma.article.findUnique({ where: { id }, include: { videoPosts: true } });
  if (!article) notFound();

  const update = async (formData: FormData) => {
    "use server";
    await updateArticle(id, formData);
  };

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">{article.title}</h1>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{article.status}</span>
      </div>
      <p className="mt-1 text-sm text-gray-500">Target: {article.targetSite}</p>
      {article.publishedUrl && (
        <p className="mt-1 text-sm text-blue-600">
          <a href={article.publishedUrl} target="_blank" rel="noreferrer">
            {article.publishedUrl}
          </a>
        </p>
      )}

      <form action={update} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-white p-5">
        <div>
          <label className="text-sm font-medium text-gray-700">Title</label>
          <input
            name="title"
            defaultValue={article.title}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700">Body</label>
          <textarea
            name="body"
            rows={14}
            defaultValue={article.body}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        <button type="submit" className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700">
          Save
        </button>
      </form>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">Publish</h2>
        <p className="mt-1 text-xs text-gray-500">
          Pushes to the target site's API (needs its *_API_URL/*_API_KEY set in .env).
        </p>
        <div className="mt-3">
          <PublishButton articleId={article.id} />
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">Video / social</h2>
        <p className="mt-1 text-xs text-gray-500">
          Queues a pending row per platform. No generation or posting is implemented yet —
          see <code>/videos</code>.
        </p>
        <form
          action={async () => {
            "use server";
            await queueVideos(article.id);
          }}
          className="mt-3"
        >
          <button
            type="submit"
            className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700"
          >
            Queue video for Instagram/YouTube/LinkedIn
          </button>
        </form>
        {article.videoPosts.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-gray-600">
            {article.videoPosts.map((v) => (
              <li key={v.id}>
                {v.platform}: {v.status}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
