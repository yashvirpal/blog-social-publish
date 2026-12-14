import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function VideosPage() {
  const videos = await prisma.videoPost.findMany({
    orderBy: { createdAt: "desc" },
    include: { article: true },
  });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-100">Videos</h1>
      <p className="mt-1 text-sm text-gray-400">
        Video generation and social posting aren't implemented yet — this just tracks what's
        queued. Queue one from an article's page.
      </p>

      <ul className="mt-6 space-y-2">
        {videos.map((video) => (
          <li
            key={video.id}
            className="flex items-center justify-between rounded-lg border border-gray-800 bg-gray-900 p-4"
          >
            <div>
              <Link href={`/articles/${video.article.id}`} className="text-sm font-medium text-gray-100 hover:text-white">
                {video.article.title}
              </Link>
              <p className="text-xs text-gray-500">{video.platform}</p>
            </div>
            <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-300">
              {video.status}
            </span>
          </li>
        ))}
        {videos.length === 0 && <p className="text-sm text-gray-500">Nothing queued yet.</p>}
      </ul>
    </div>
  );
}
