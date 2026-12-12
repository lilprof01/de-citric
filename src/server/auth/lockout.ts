import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getDb } from "@/server/db";

const WINDOW_MS = 15 * 60 * 1000;
/** Per email: 5 failed logins in 15 minutes locks that account's login for the window. */
const MAX_EMAIL_FAILS = 5;
/** Per IP: catches one device trying many emails. */
const MAX_IP_FAILS = 20;

/** The IP is hashed with the secret so the table never stores raw addresses. */
export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256")
    .update(`${ip}:${process.env.AUTH_SECRET ?? ""}`)
    .digest("hex");
}

export async function isLockedOut(email: string, ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);
  const db = getDb();
  const [emailFails, ipFails] = await Promise.all([
    db.loginAttempt.count({ where: { email, success: false, createdAt: { gte: since } } }),
    db.loginAttempt.count({ where: { ipHash, success: false, createdAt: { gte: since } } }),
  ]);
  return emailFails >= MAX_EMAIL_FAILS || ipFails >= MAX_IP_FAILS;
}

export async function recordLoginAttempt(
  email: string,
  ipHash: string,
  success: boolean,
): Promise<void> {
  const db = getDb();
  await db.loginAttempt.create({ data: { email, ipHash, success } });
  // A good login clears that email's failures so an old typo streak does not count later.
  if (success) {
    await db.loginAttempt.deleteMany({ where: { email, success: false } });
  }
}
