"use client";

import { ErrorState } from "@/components/state-cards";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4">
      <ErrorState title="Unable to load this page" message={error.message || "An unexpected error occurred."} />
      <div className="text-center">
        <button type="button" className="btn-secondary" onClick={reset}>
          Retry
        </button>
      </div>
    </div>
  );
}
