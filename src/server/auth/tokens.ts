import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { AuthTokenKind } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

/** Invite links live a day, reset links an hour. */
export const TOKEN_TTL_SECONDS: Record<AuthTokenKind, number> = {
  INVITE: 24 * 60 * 60,
  RESET: 60 * 60,
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Creates a one-time link token (only its hash is stored) and voids the user's older
 * unused tokens of the same kind, so only the newest link works.
 */
export async function issueAuthToken(userId: string, kind: AuthTokenKind): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const db = getDb();
  await db.$transaction([
    db.authToken.updateMany({
      where: { userId, kind, usedAt: null },
      data: { usedAt: new Date() },
    }),
    db.authToken.create({
      data: {
        userId,
        kind,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS[kind] * 1000),
      },
    }),
  ]);
  return token;
}

/** Path of the page where the token is redeemed; callers prefix the site origin. */
export function setPasswordPath(token: string): string {
  return `/admin/set-password?token=${encodeURIComponent(token)}`;
}

/** Valid (unused, unexpired) token with an active user, or null. Does not consume it. */
export async function findUsableToken(token: string) {
  if (!token || token.length > 100) return null;
  const row = await getDb().authToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true, active: true } } },
  });
  if (!row || row.usedAt || row.expiresAt <= new Date() || !row.user.active) return null;
  return row;
}
