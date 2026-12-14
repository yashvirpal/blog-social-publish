import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function ArticlesPage() {
  const articles = await prisma.article.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-100">Articles</h1>
        <Link href="/articles/new" className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white">
          New article
        </Link>
      </div>

      <ul className="mt-6 space-y-2">
        {articles.map((article) => (
          <li key={article.id} className="rounded-lg border border-gray-800 bg-gray-900 p-4">
            <Link href={`/articles/${article.id}`} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-100">{article.title}</p>
                <p className="text-xs text-gray-500">{article.targetSite}</p>
              </div>
              <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-300">
                {article.status}
              </span>
            </Link>
          </li>
        ))}
        {articles.length === 0 && <p className="text-sm text-gray-500">No articles yet.</p>}
      </ul>
    </div>
  );
}
