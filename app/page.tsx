import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function Home() {
  const [unreviewedSummaries, draftArticles, pendingVideos, sources] = await Promise.all([
    prisma.summary.count({ where: { status: "NEW" } }),
    prisma.article.count({ where: { status: "DRAFT" } }),
    prisma.videoPost.count({ where: { status: { in: ["PENDING", "GENERATING"] } } }),
    prisma.source.count({ where: { enabled: true } }),
  ]);

  const cards = [
    { label: "Summaries to review", value: unreviewedSummaries, href: "/summaries" },
    { label: "Draft articles", value: draftArticles, href: "/articles" },
    { label: "Pending videos", value: pendingVideos, href: "/videos" },
    { label: "Active sources", value: sources, href: "/sources" },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-900">blog-social-publish</h1>
      <p className="mt-1 text-sm text-gray-600">
        Newsletter ingest → summary (EN/HI) → article → blog publish → video/social.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-lg border border-gray-200 bg-white p-4 hover:border-gray-300"
          >
            <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
            <p className="mt-1 text-sm text-gray-600">{card.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
