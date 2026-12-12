"use server";

import { refresh, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { toMinutes } from "@/lib/hours";
import { logActivity } from "@/server/activity";
import { fields, firstIssue, lines, optionalText, SAVE_FAILED, text, type EditorState } from "@/server/admin/content";
import { clientIpHash, isLockedOut, recordLoginAttempt } from "@/server/auth/lockout";
import { verifyPassword } from "@/server/auth/password";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { contentTags } from "@/server/content";
import { getDb } from "@/server/db";
import { notifyBankChanged } from "@/server/mail/notify";
import type { BankDetails } from "@/server/mail/templates";
import { requestOrigin } from "@/server/request-origin";

const PATH = "/admin/settings";

const phone = (label: string) =>
  z.string().transform((v, ctx) => {
    const e164 = normalizePhone(v);
    if (!e164) {
      ctx.addIssue({ code: "custom", message: `${label}: enter a valid number, e.g. 0810 759 7790.` });
      return z.NEVER;
    }
    return e164;
  });

/** "@name", "name" or a profile link → "name". */
const username = (label: string, host: string) =>
  z.string().transform((v, ctx) => {
    const raw = v.trim();
    const fromUrl = raw.match(new RegExp(`${host.replace(".", "\\.")}/@?([^/?#]+)`, "i"));
    const name = (fromUrl?.[1] ?? raw).replace(/^@/, "");
    if (!/^[A-Za-z0-9._]{1,30}$/.test(name)) {
      ctx.addIssue({ code: "custom", message: `${label}: enter the username, e.g. @decitricskincare_ng.` });
      return z.NEVER;
    }
    return name;
  });

const coordinate = (label: string, limit: number) =>
  z.coerce
    .number(`${label}: enter a number.`)
    .min(-limit, `${label} is out of range.`)
    .max(limit, `${label} is out of range.`);

/** Hosts a Google Business Profile share link can come from. */
const GOOGLE_HOSTS = /(^|\.)(google\.com|google\.com\.ng|goo\.gl|g\.page|share\.google)$/i;

/** Optional: empty → null. Otherwise a full https:// link on a Google host. */
const googleBusinessUrl = optionalText(300).pipe(
  z
    .url({ protocol: /^https$/, error: "Google Business Profile: paste the full https:// link, or leave it empty." })
    .refine((v) => GOOGLE_HOSTS.test(new URL(v).hostname), "Google Business Profile: paste the link Google gives you (Share → Copy link).")
    .nullable(),
);

const businessSchema = z.object({
  name: text("Business name", 60),
  shortName: text("Short name", 30),
  tagline: text("Tagline", 80),
  description: text("Description", 300),
  owner: text("Owner's full name", 80),
  ownerAlias: text("Owner known as", 30),
  phone: phone("Phone number"),
  whatsapp: phone("WhatsApp number"),
  email: optionalText(120).pipe(z.email("Enter a valid email address, or leave it empty.").nullable()),
  instagram: username("Instagram", "instagram.com"),
  tiktok: username("TikTok", "tiktok.com"),
  tiktokLikes: text("TikTok likes", 12),
  addressLines: lines("Address", 4, 100),
  mapQuery: text("Map search text", 150),
  lat: coordinate("Latitude", 90),
  lng: coordinate("Longitude", 180),
  mapUrl: z.url({ protocol: /^https$/, error: "Map link: paste the full https:// link." }),
  areaServed: lines("Areas served", 12, 40),
  googleBusinessUrl,
});

const BUSINESS_FIELDS = [
  "name",
  "shortName",
  "tagline",
  "description",
  "owner",
  "ownerAlias",
  "phone",
  "whatsapp",
  "email",
  "instagram",
  "tiktok",
  "tiktokLikes",
  "addressLines",
  "mapQuery",
  "lat",
  "lng",
  "mapUrl",
  "areaServed",
  "googleBusinessUrl",
] as const;

export async function updateBusiness(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = businessSchema.safeParse(fields(formData, BUSINESS_FIELDS));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { phone: phoneE164, whatsapp, instagram, tiktok, ...rest } = parsed.data;

  try {
    await getDb().businessSettings.update({
      where: { id: 1 },
      data: {
        ...rest,
        phoneE164,
        phoneDisplay: formatPhone(phoneE164),
        whatsapp: whatsapp.slice(1),
        instagram: `https://www.instagram.com/${instagram}/`,
        instagramHandle: `@${instagram}`,
        tiktok: `https://www.tiktok.com/@${tiktok}`,
        tiktokHandle: `@${tiktok}`,
      },
    });
    await logActivity({ userId: me.id, action: "settings.business.update", entity: "BusinessSettings", entityId: "1" });
  } catch (error) {
    console.error("[settings] business update failed", error);
    return { error: SAVE_FAILED };
  }
  updateTag(contentTags.settings);
  refresh();
  return { success: "Saved." };
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export async function updateOpeningHours(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);

  const days: { weekday: number; opensMin: number; closesMin: number; closed: boolean }[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const day = DAY_NAMES[weekday];
    const closed = formData.get(`closed-${weekday}`) === "on";
    const opens = timeSchema.safeParse(formData.get(`opens-${weekday}`));
    const closes = timeSchema.safeParse(formData.get(`closes-${weekday}`));
    if (!opens.success || !closes.success) {
      if (closed) {
        // Closed days keep whatever times they had; defaults if the inputs were cleared.
        days.push({ weekday, opensMin: 480, closesMin: 1200, closed });
        continue;
      }
      return { error: `${day}: enter an opening and a closing time.` };
    }
    const opensMin = toMinutes(opens.data);
    const closesMin = toMinutes(closes.data);
    // Bookings start on the hour and last an hour, so an open day needs one whole hour inside it.
    if (!closed && Math.floor(closesMin / 60) - 1 < Math.ceil(opensMin / 60)) {
      return { error: `${day}: leave at least one full hour for a booking, e.g. open 8:00, close 9:00.` };
    }
    days.push({ weekday, opensMin, closesMin, closed });
  }
  if (days.every((d) => d.closed)) return { error: "At least one day must be open." };

  try {
    const db = getDb();
    await db.$transaction(
      days.map(({ weekday, ...data }) =>
        db.openingHours.upsert({ where: { weekday }, create: { weekday, ...data }, update: data }),
      ),
    );
    await logActivity({ userId: me.id, action: "hours.update", entity: "OpeningHours", details: { days } });
  } catch (error) {
    console.error("[settings] hours update failed", error);
    return { error: SAVE_FAILED };
  }
  updateTag(contentTags.hours);
  refresh();
  return { success: "Saved. Booking times follow the new hours." };
}

const bankSchema = z.object({
  bankName: text("Bank name", 60),
  accountNumber: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{10}$/, "Account number: 10 digits.")),
  accountName: text("Account name", 80),
  password: z.string().min(1, "Enter your password to change bank details.").max(128),
});

const WRONG_PASSWORD = "That password isn't right.";

/**
 * Customers pay for orders to these details, so a change needs the signed-in person's
 * password again. Wrong tries count as failed logins (same 5 per 15 minutes lockout).
 * Every change emails all active super admins.
 */
export async function updateBankDetails(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = bankSchema.safeParse(
    fields(formData, ["bankName", "accountNumber", "accountName", "password"] as const),
  );
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { password, ...bank } = parsed.data;
  let before: BankDetails | null = null;

  try {
    const db = getDb();
    const ipHash = await clientIpHash();
    const email = me.email.toLowerCase();
    if (await isLockedOut(email, ipHash)) {
      return { error: "Too many wrong passwords. Wait 15 minutes and try again." };
    }
    const user = await db.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    const ok = Boolean(user?.passwordHash) && (await verifyPassword(user!.passwordHash!, password));
    if (!ok) {
      await recordLoginAttempt(email, ipHash, false);
      return { error: WRONG_PASSWORD };
    }

    before = await db.businessSettings.findUnique({
      where: { id: 1 },
      select: { bankName: true, accountNumber: true, accountName: true },
    });
    await db.businessSettings.update({ where: { id: 1 }, data: bank });
    await logActivity({
      userId: me.id,
      action: "settings.bank.update",
      entity: "BusinessSettings",
      entityId: "1",
      details: { from: before, to: bank },
    });
  } catch (error) {
    console.error("[settings] bank update failed", error);
    return { error: SAVE_FAILED };
  }
  updateTag(contentTags.settings);
  refresh();

  // Warn every super admin, after the response: the change is saved whatever email does.
  try {
    const change = { by: me.name, at: new Date(), before, after: bank };
    const origin = await requestOrigin();
    after(() => notifyBankChanged(change, origin));
  } catch (error) {
    console.error("[settings] could not schedule bank email", error);
  }
  return { success: "Bank details changed. New bookings show them now." };
}

const notifySchema = z.object({
  notifyEmail: optionalText(120).pipe(z.email("Enter a valid email address, or leave it empty.").nullable()),
});

/** Extra address for new-booking and new-review emails (admins get them anyway). Never public. */
export async function updateNotifyEmail(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = notifySchema.safeParse(fields(formData, ["notifyEmail"] as const));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const notifyEmail = parsed.data.notifyEmail?.toLowerCase() ?? null;

  try {
    await getDb().businessSettings.update({ where: { id: 1 }, data: { notifyEmail } });
    await logActivity({ userId: me.id, action: "settings.notify.update", entity: "BusinessSettings", entityId: "1" });
  } catch (error) {
    console.error("[settings] notify email update failed", error);
    return { error: SAVE_FAILED };
  }
  // Nothing public reads notifyEmail, so no cache tag to update.
  refresh();
  return { success: "Saved." };
}
