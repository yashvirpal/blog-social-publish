"use client";

import { useActionState } from "react";
import { publishArticleAction } from "../actions";

export default function PublishButton({ articleId }: { articleId: string }) {
  const [result, formAction, pending] = useActionState(
    async () => publishArticleAction(articleId),
    undefined
  );

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white disabled:opacity-50"
        >
          {pending ? "Publishing..." : "Publish"}
        </button>
      </form>
      {result && (
        <p className={`mt-2 text-xs ${result.ok ? "text-green-400" : "text-red-400"}`}>{result.message}</p>
      )}
    </div>
  );
}
