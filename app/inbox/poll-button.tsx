"use client";

import { useActionState } from "react";
import { pollNow } from "./actions";
import type { PollResult } from "@/lib/pipeline";

async function action(_prev: PollResult | undefined): Promise<PollResult> {
  return pollNow();
}

export default function PollButton() {
  const [result, formAction, pending] = useActionState(action, undefined);

  return (
    <div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-gray-100 px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white disabled:opacity-50"
        >
          {pending ? "Polling..." : "Poll now"}
        </button>
      </form>
      {result && (
        <p className="mt-2 text-xs text-gray-500">
          Fetched {result.fetched}, stored {result.stored}, skipped {result.skippedDuplicates}
          {result.errors.length > 0 && `, ${result.errors.length} error(s)`}.
        </p>
      )}
    </div>
  );
}
