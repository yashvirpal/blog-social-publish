import { isGoogleConnected } from "@/lib/gmail";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const { connected: justConnected, error } = await searchParams;
  const { connected, email } = await isGoogleConnected();
  const hasGoogleCreds = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <div className="mx-auto w-full max-w-2xl flex-1 px-6 py-10">
      <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>

      {justConnected && (
        <p className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">
          Gmail connected successfully.
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800">Connection failed: {error}</p>
      )}

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">Gmail</h2>
        {connected ? (
          <p className="mt-2 text-sm text-gray-600">
            Connected as <span className="font-medium">{email}</span>.
          </p>
        ) : (
          <p className="mt-2 text-sm text-gray-600">Not connected.</p>
        )}

        {!hasGoogleCreds && (
          <p className="mt-2 text-sm text-amber-700">
            Set <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, and{" "}
            <code>GOOGLE_REDIRECT_URI</code> in <code>.env</code> first (create an OAuth client at{" "}
            <code>console.cloud.google.com</code> with the Gmail API enabled).
          </p>
        )}

        <a
          href="/api/google/connect"
          className="mt-4 inline-block rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white"
        >
          {connected ? "Reconnect Gmail" : "Connect Gmail"}
        </a>
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">Summarization</h2>
        <p className="mt-2 text-sm text-gray-600">
          Using the placeholder summarizer (no LLM wired up yet) — see{" "}
          <code>lib/summarizer.ts</code>. Summaries are truncated source text, not real
          AI-generated ones, until an LLM provider is plugged in there.
        </p>
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-900">Publishing</h2>
        <p className="mt-2 text-sm text-gray-600">
          Blog publish targets and social platforms need their API
          credentials filled into <code>.env</code> (see <code>.env.example</code>)
          before those steps will do anything beyond saving drafts.
        </p>
      </section>
    </div>
  );
}
