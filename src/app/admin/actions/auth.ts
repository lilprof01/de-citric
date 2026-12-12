"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/server/activity";
import { clientIpHash, isLockedOut, recordLoginAttempt } from "@/server/auth/lockout";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  burnPasswordCheck,
  hashPassword,
  verifyPassword,
} from "@/server/auth/password";
import { ANY_ROLE, requireRole, startSession } from "@/server/auth/session";
import { findUsableToken, hashToken } from "@/server/auth/tokens";
import { getDb } from "@/server/db";

export type FormState = { error?: string; success?: string };

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

/** Only same-site admin paths, so ?next= can't bounce someone to another site. */
function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/admin(\/|\?|$)/.test(value) ? value : "/admin";
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(PASSWORD_MAX),
});

const WRONG = "That email and password don't match.";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: WRONG };
  const { email, password } = parsed.data;

  let user: { id: string; passwordHash: string | null; active: boolean; sessionVersion: number } | null;
  try {
    const ipHash = await clientIpHash();
    if (await isLockedOut(email, ipHash)) {
      return { error: "Too many attempts. Wait 15 minutes, then try again." };
    }

    user = await getDb().user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, active: true, sessionVersion: true },
    });
    const ok =
      user?.passwordHash && user.active
        ? await verifyPassword(user.passwordHash, password)
        : await burnPasswordCheck(password).then(() => false);

    await recordLoginAttempt(email, ipHash, ok);
    if (!ok || !user) return { error: WRONG };

    await getDb().user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await startSession(user);
  } catch (error) {
    console.error("[auth] login failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  await logActivity({ userId: user.id, action: "auth.login" });
  redirect(safeNext(formData.get("next")));
}

const setPasswordSchema = z
  .object({ token: z.string().min(1).max(100), password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two passwords don't match." });

/** Redeems an invite or reset link: sets the password, signs out older sessions, signs in. */
export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = setPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let userId: string;
  let kind: string;
  try {
    const row = await findUsableToken(parsed.data.token);
    if (!row) return { error: "This link has expired or was already used. Ask for a new one." };
    userId = row.userId;
    kind = row.kind;

    const passwordHash = await hashPassword(parsed.data.password);
    const now = new Date();
    const user = await getDb().$transaction(async (tx) => {
      // Atomic claim: only one request can flip usedAt, so a double submit can't reuse the link.
      const claimed = await tx.authToken.updateMany({
        where: { tokenHash: hashToken(parsed.data.token), usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return null;
      // Any other open links for the account die with it.
      await tx.authToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
      return tx.user.update({
        where: { id: userId },
        data: { passwordHash, sessionVersion: { increment: 1 }, lastLoginAt: now },
        select: { id: true, sessionVersion: true },
      });
    });
    if (!user) return { error: "This link has expired or was already used. Ask for a new one." };

    await startSession(user);
  } catch (error) {
    console.error("[auth] set password failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  await logActivity({ userId, action: kind === "INVITE" ? "auth.invite.accept" : "auth.password.reset" });
  redirect("/admin");
}

const changePasswordSchema = z
  .object({ current: z.string().min(1).max(PASSWORD_MAX), password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The two new passwords don't match." });

/** Signs out every other device; this one gets a fresh cookie. */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireRole(ANY_ROLE, "/admin/account");
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    const db = getDb();
    const row = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    if (!row?.passwordHash || !(await verifyPassword(row.passwordHash, parsed.data.current))) {
      return { error: "Your current password is not right." };
    }
    const user = await db.user.update({
      where: { id: me.id },
      data: {
        passwordHash: await hashPassword(parsed.data.password),
        sessionVersion: { increment: 1 },
      },
      select: { id: true, sessionVersion: true },
    });
    await startSession(user);
  } catch (error) {
    console.error("[auth] change password failed", error);
    return { error: "Something went wrong. Please try again." };
  }

  await logActivity({ userId: me.id, action: "auth.password.change" });
  return { success: "Password changed. Other devices have been signed out." };
}
