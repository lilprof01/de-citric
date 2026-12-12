import "server-only";
import { headers } from "next/headers";

/**
 * Origin of the current request (localhost, preview or live), for links in emails and
 * copyable invite links. Call it during the request, not inside `after()`.
 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3110";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
