"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Role } from "@/generated/prisma/client";
import { logActivity } from "@/server/activity";
import { MANAGERS, requireRole, type SessionUser } from "@/server/auth/session";
import { issueAuthToken, setPasswordPath } from "@/server/auth/tokens";
import { getDb } from "@/server/db";
import { sendMail, type SendResult } from "@/server/mail/send";
import { inviteMail, resetMail } from "@/server/mail/templates";
import { requestOrigin } from "@/server/request-origin";

export type UserFormState = { error?: string; link?: string; linkFor?: string; emailNote?: string };

const roleSchema = z.enum(["SUPER_ADMIN", "ADMIN", "STAFF"]);

/** Absolute link on whatever host served this request (localhost, preview or live). */
async function absoluteLink(path: string): Promise<string> {
  return `${await requestOrigin()}${path}`;
}

async function studioName(): Promise<string> {
  const s = await getDb().businessSettings.findUnique({ where: { id: 1 }, select: { name: true } });
  return s?.name ?? "De-citric Skincare";
}

/**
 * Emails the link too (the copyable link stays the main way). Waits for the answer, at
 * most ~8s, so the page can say whether it went out. Never throws.
 */
async function emailLink(
  kind: "INVITE" | "RESET",
  to: { name: string; email: string; role: Role },
  inviter: string,
  link: string,
): Promise<string> {
  let result: SendResult = "failed";
  try {
    const studio = await studioName();
    const mail = kind === "INVITE" ? inviteMail(studio, to, inviter, link) : resetMail(studio, to, link);
    result = await sendMail({ ...mail, to: to.email });
  } catch (error) {
    console.error("[users] link email failed", error);
  }
  if (result === "sent") return `Also emailed to ${to.email}.`;
  if (result === "off") return "Email isn't set up yet, so copy the link and send it to them on WhatsApp.";
  return "The email didn't go through, so copy the link and send it to them on WhatsApp.";
}

/** ADMIN may hand out ADMIN or STAFF; only SUPER_ADMIN may create or touch a SUPER_ADMIN. */
function canAssign(me: SessionUser, role: Role): boolean {
  return me.role === "SUPER_ADMIN" || role !== "SUPER_ADMIN";
}

type Target = { id: string; name: string; email: string; role: Role; active: boolean; passwordHash: string | null };

async function loadTarget(me: SessionUser, userId: unknown): Promise<Target | string> {
  if (typeof userId !== "string" || !userId) return "That account no longer exists.";
  if (userId === me.id) return "Change your own account from the Account page.";
  const target = await getDb().user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, active: true, passwordHash: true },
  });
  if (!target) return "That account no longer exists.";
  if (!canAssign(me, target.role)) return "Only a super admin can change a super admin.";
  return target;
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Enter their name.").max(60),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  role: roleSchema,
});

export async function createUser(_prev: UserFormState, formData: FormData): Promise<UserFormState> {
  const me = await requireRole(MANAGERS, "/admin/users");
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!canAssign(me, parsed.data.role)) return { error: "Only a super admin can add a super admin." };

  try {
    const db = getDb();
    if (await db.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } })) {
      return { error: "Someone already has that email." };
    }
    const user = await db.user.create({
      data: parsed.data,
      select: { id: true, name: true, email: true, role: true },
    });
    const link = await absoluteLink(setPasswordPath(await issueAuthToken(user.id, "INVITE")));
    await logActivity({
      userId: me.id,
      action: "user.create",
      entity: "User",
      entityId: user.id,
      details: { role: parsed.data.role },
    });
    const emailNote = await emailLink("INVITE", user, me.name, link);
    refresh();
    return { link, linkFor: `${user.name}'s invite link (works once, for 24 hours)`, emailNote };
  } catch (error) {
    console.error("[users] create failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}

/** New invite link if they never set a password, otherwise a password reset link. */
export async function issueLink(_prev: UserFormState, formData: FormData): Promise<UserFormState> {
  const me = await requireRole(MANAGERS, "/admin/users");
  try {
    const target = await loadTarget(me, formData.get("userId"));
    if (typeof target === "string") return { error: target };
    if (!target.active) return { error: "Turn the account back on first." };

    const kind = target.passwordHash ? "RESET" : "INVITE";
    const link = await absoluteLink(setPasswordPath(await issueAuthToken(target.id, kind)));
    await logActivity({ userId: me.id, action: `user.link.${kind.toLowerCase()}`, entity: "User", entityId: target.id });
    const emailNote = await emailLink(kind, target, me.name, link);
    return {
      link,
      emailNote,
      linkFor:
        kind === "INVITE"
          ? `${target.name}'s new invite link (works once, for 24 hours)`
          : `${target.name}'s password reset link (works once, for 1 hour)`,
    };
  } catch (error) {
    console.error("[users] link failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}

export async function changeRole(_prev: UserFormState, formData: FormData): Promise<UserFormState> {
  const me = await requireRole(MANAGERS, "/admin/users");
  const role = roleSchema.safeParse(formData.get("role"));
  if (!role.success) return { error: "Pick a role." };
  if (!canAssign(me, role.data)) return { error: "Only a super admin can make someone a super admin." };

  try {
    const target = await loadTarget(me, formData.get("userId"));
    if (typeof target === "string") return { error: target };
    if (target.role === role.data) return {};

    // New role → sign them out so their menus and permissions update everywhere.
    await getDb().user.update({
      where: { id: target.id },
      data: { role: role.data, sessionVersion: { increment: 1 } },
    });
    await logActivity({
      userId: me.id,
      action: "user.role",
      entity: "User",
      entityId: target.id,
      details: { from: target.role, to: role.data },
    });
    refresh();
    return {};
  } catch (error) {
    console.error("[users] role change failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}

export async function setActive(_prev: UserFormState, formData: FormData): Promise<UserFormState> {
  const me = await requireRole(MANAGERS, "/admin/users");
  const active = formData.get("active") === "true";

  try {
    const target = await loadTarget(me, formData.get("userId"));
    if (typeof target === "string") return { error: target };

    const db = getDb();
    await db.$transaction([
      // Turning off signs them out at once and kills any open invite/reset link.
      db.user.update({
        where: { id: target.id },
        data: { active, sessionVersion: { increment: 1 } },
      }),
      ...(active
        ? []
        : [db.authToken.updateMany({ where: { userId: target.id, usedAt: null }, data: { usedAt: new Date() } })]),
    ]);
    await logActivity({
      userId: me.id,
      action: active ? "user.activate" : "user.deactivate",
      entity: "User",
      entityId: target.id,
    });
    refresh();
    return {};
  } catch (error) {
    console.error("[users] activate failed", error);
    return { error: "Something went wrong. Please try again." };
  }
}
