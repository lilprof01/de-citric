import "server-only";
import { booking as siteBooking } from "@/content/site";
import { itemPriceLabel } from "@/lib/booking";
import { getDb } from "@/server/db";
import { sendToEach } from "./send";
import { bankChangedMail, newBookingMail, newReviewMail, type BankDetails } from "./templates";

/**
 * Everything here runs inside `after()`, once the customer or admin already has their
 * answer. Each function catches its own errors: an email problem is only logged.
 */

async function studioName(): Promise<string> {
  const s = await getDb().businessSettings.findUnique({ where: { id: 1 }, select: { name: true } });
  return s?.name ?? "De-citric Skincare";
}

/** Settings "Notification email" plus every active super admin and admin, no duplicates. */
async function teamRecipients(): Promise<{ studio: string; to: string[] }> {
  const db = getDb();
  const [settings, users] = await Promise.all([
    db.businessSettings.findUnique({ where: { id: 1 }, select: { name: true, notifyEmail: true } }),
    db.user.findMany({
      where: { active: true, role: { in: ["SUPER_ADMIN", "ADMIN"] } },
      select: { email: true },
    }),
  ]);
  const all = [settings?.notifyEmail, ...users.map((u) => u.email)]
    .filter((e): e is string => Boolean(e))
    .map((e) => e.trim().toLowerCase());
  return { studio: settings?.name ?? "De-citric Skincare", to: [...new Set(all)] };
}

export async function notifyNewBooking(reference: string, origin: string): Promise<void> {
  try {
    const b = await getDb().booking.findUnique({
      where: { reference },
      include: { items: { orderBy: { id: "asc" } } },
    });
    if (!b) return;
    const { studio, to } = await teamRecipients();
    if (!to.length) return;
    const mail = newBookingMail(
      studio,
      {
        reference: b.reference,
        name: b.name,
        phoneE164: b.phone,
        fulfilment: b.fulfilment,
        address: b.address,
        items: b.items.map((i) => ({ name: i.name, qty: i.qty, price: itemPriceLabel(i) })),
        totalKobo: b.totalKobo,
        totalIsMinimum: b.totalIsMinimum,
        note: b.note,
      },
      `${origin}/admin/bookings?q=${encodeURIComponent(b.reference)}`,
    );
    await sendToEach(to, mail);
  } catch (error) {
    console.error("[mail] booking notification failed", error);
  }
}

export async function notifyNewReview(reviewId: string, origin: string): Promise<void> {
  try {
    const r = await getDb().review.findUnique({
      where: { id: reviewId },
      select: { author: true, service: true, rating: true, body: true, status: true },
    });
    if (!r || r.status !== "PENDING") return;
    const { studio, to } = await teamRecipients();
    if (!to.length) return;
    await sendToEach(to, newReviewMail(studio, r, `${origin}/admin/reviews`));
  } catch (error) {
    console.error("[mail] review notification failed", error);
  }
}

/** Goes to every active super admin, whoever made the change. */
export async function notifyBankChanged(
  change: { by: string; at: Date; before: BankDetails | null; after: BankDetails },
  origin: string,
): Promise<void> {
  try {
    const db = getDb();
    const [studio, supers] = await Promise.all([
      studioName(),
      db.user.findMany({ where: { active: true, role: "SUPER_ADMIN" }, select: { email: true } }),
    ]);
    if (!supers.length) return;
    const mail = bankChangedMail(studio, { ...change, timeZone: siteBooking.timeZone }, `${origin}/admin/settings`);
    await sendToEach(
      supers.map((u) => u.email),
      mail,
    );
  } catch (error) {
    console.error("[mail] bank change notification failed", error);
  }
}
