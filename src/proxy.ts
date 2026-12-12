import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/server/auth/jwt";

/** Reachable without a session: signing in/out and redeeming invite / reset links. */
const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/logout", "/admin/set-password"];

/**
 * Cheap first gate for /admin: a valid signature, or a redirect to the login page.
 * It does not touch the DB, so it is NOT the security boundary: every admin page and
 * Server Action calls requireRole(), which checks the account is active and the
 * session version still matches.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.includes(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token && (await verifySession(token).catch(() => null))) return NextResponse.next();

  const url = new URL("/admin/login", request.url);
  url.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin/:path*"],
};
