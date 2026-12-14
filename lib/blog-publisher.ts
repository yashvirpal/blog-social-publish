import type { TargetSite } from "@/app/generated/prisma/client";

interface SiteConfig {
  apiUrl?: string;
  apiKey?: string;
}

function configFor(site: TargetSite): SiteConfig {
  if (site === "YASHVIRPAL_COM") {
    return {
      apiUrl: process.env.YASHVIRPAL_COM_API_URL,
      apiKey: process.env.YASHVIRPAL_COM_API_KEY,
    };
  }
  return {
    apiUrl: process.env.THECREATIVECODERS_COM_API_URL,
    apiKey: process.env.THECREATIVECODERS_COM_API_KEY,
  };
}

/**
 * Publishes an article to the chosen site's API. The request shape below
 * (POST {title, body, status: "publish"} with a Bearer key) is a generic
 * placeholder, not a contract taken from either site's real API — adjust
 * the path/payload here once that's known.
 */
export async function publishArticle(article: {
  title: string;
  body: string;
  targetSite: TargetSite;
}): Promise<{ url: string }> {
  const { apiUrl, apiKey } = configFor(article.targetSite);
  if (!apiUrl || !apiKey) {
    throw new Error(
      `No publish API configured for ${article.targetSite}. Set its *_API_URL and *_API_KEY in .env.`
    );
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ title: article.title, body: article.body, status: "publish" }),
  });

  if (!response.ok) {
    throw new Error(`Publish failed (${response.status}): ${await response.text()}`);
  }

  const data = (await response.json()) as { url?: string; link?: string };
  const url = data.url ?? data.link;
  if (!url) throw new Error("Publish API did not return a url/link field.");
  return { url };
}
