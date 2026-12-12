import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/client";
import { getDb } from "@/server/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from "./jwt";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/** Server Actions only (cookies can't be set while rendering). */
export async function startSession(user: { id: string; sessionVersion: number }): Promise<void> {
  const token = await signSession({ sub: user.id, sv: user.sessionVersion });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
}

export async function endSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", cookieOptions(0));
}

/**
 * The signed-in user, checked against the DB on every request: the account must still be
 * active and its sessionVersion must match the cookie, so deactivating a user or changing
 * a password signs them out everywhere at once. Deduped per request with React cache().
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifySession(token);
  if (!claims) return null;

  const user = await getDb().user.findUnique({
    where: { id: claims.sub },
    select: { id: true, name: true, email: true, role: true, active: true, sessionVersion: true },
  });
  if (!user || !user.active || user.sessionVersion !== claims.sv) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/** Every role that may use the admin area. */
export const ANY_ROLE: Role[] = ["SUPER_ADMIN", "ADMIN", "STAFF"];
/** Everything except the bookings-only STAFF role. */
export const MANAGERS: Role[] = ["SUPER_ADMIN", "ADMIN"];

/**
 * Call at the top of every admin page and Server Action. Signed out → login page;
 * signed in without the role → 404 (the page does not exist for them).
 */
export async function requireRole(roles: Role[], next = "/admin"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  if (!roles.includes(user.role)) notFound();
  return user;
}
