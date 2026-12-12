"use client";

import { buttonClass } from "@/components/admin/styles";

/** Shown when an admin page fails (usually the database is unreachable). */
export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="flex max-w-sm flex-col gap-4">
        <h1 className="font-display text-4xl">Something went wrong</h1>
        <p className="text-[15px] text-muted">
          The admin could not load. Check your connection and try again. The public site is not
          affected.
        </p>
        <button type="button" onClick={reset} className={buttonClass.primary}>
          TRY AGAIN
        </button>
      </div>
    </main>
  );
}
