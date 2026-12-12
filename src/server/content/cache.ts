import "server-only";
import { cacheLife } from "next/cache";

/**
 * Cache tags for public content. Admin saves (step 5+) call updateTag(contentTags.x)
 * from the Server Action so the next visitor gets fresh data.
 */
export const contentTags = {
  settings: "content:settings",
  hours: "content:hours",
  categories: "content:categories",
  prices: "content:prices",
  reviews: "content:reviews",
  images: "content:images",
} as const;

/** Well under the 50s limit Next allows for filling a "use cache" entry during a build. */
const DB_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Call inside a "use cache" function. A successful read is kept until its tag is
 * revalidated (`max`). Any error, or `null` (e.g. no settings row yet), returns the
 * site.ts fallback and caches it briefly (`minutes`) so the next refresh retries the DB.
 */
export async function readOrFallback<T>(
  label: string,
  read: () => Promise<T | null>,
  fallback: () => T,
): Promise<T> {
  try {
    const value = await withTimeout(read(), DB_TIMEOUT_MS);
    if (value === null) throw new Error("no rows");
    cacheLife("max");
    return value;
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);
    console.warn(`[content] ${label}: DB read failed, using site.ts fallback (${reason})`);
    cacheLife("minutes");
    return fallback();
  }
}
