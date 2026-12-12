import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { MAX_LINES, MAX_QTY, quote } from "@/lib/booking";
import { normalizePhone } from "@/lib/phone";
import { pickup } from "@/content/site";
import { getDb } from "@/server/db";

/** What the cart sends at checkout. Prices never come from the client. */
export const bookingInputSchema = z
  .object({
    lines: z
      .array(z.object({ id: z.string().min(1).max(64), qty: z.number().int().min(1).max(MAX_QTY) }))
      .min(1)
      .max(MAX_LINES),
    fulfilment: z.enum(["pickup", "delivery"]),
    address: z.string().trim().max(300),
    name: z.string().trim().min(2).max(60),
    phone: z
      .string()
      .max(30)
      .transform((v, ctx) => {
        const e164 = normalizePhone(v);
        if (!e164) {
          ctx.addIssue({ code: "custom", message: "Invalid phone number" });
          return z.NEVER;
        }
        return e164;
      }),
    note: z.string().trim().max(400),
    /** Honeypot: a hidden field people never see. Anything in it means a bot. */
    website: z.string().max(200).optional(),
  })
  .refine((v) => v.fulfilment === "pickup" || v.address.length >= 5, { path: ["address"] })
  .refine((v) => v.fulfilment === "delivery" || pickup.enabled, { path: ["fulfilment"] });

export type BookingInput = z.input<typeof bookingInputSchema>;

/** Per IP (hashed): enough for a real customer who edits and re-sends a few times. */
const RATE_LIMITS = [
  { windowMs: 60 * 60 * 1000, max: 5 },
  { windowMs: 24 * 60 * 60 * 1000, max: 12 },
];

export async function isRateLimited(ipHash: string): Promise<boolean> {
  const db = getDb();
  const counts = await Promise.all(
    RATE_LIMITS.map(({ windowMs }) =>
      db.booking.count({ where: { ipHash, createdAt: { gte: new Date(Date.now() - windowMs) } } }),
    ),
  );
  return counts.some((n, i) => n >= RATE_LIMITS[i].max);
}

// No 0/O, 1/I/L: the reference is read out and typed by people.
const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function newReference(): string {
  let code = "";
  for (let i = 0; i < 5; i++) code += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `DC-${code}`;
}

type SaveResult = { ok: true; reference: string } | { ok: false; reason: string };

/**
 * Re-prices every product from the DB (visible, orderable, in a visible category), then
 * stores the order with a snapshot of each line. Throws only on DB errors.
 */
export async function saveBooking(
  input: z.output<typeof bookingInputSchema>,
  ipHash: string,
): Promise<SaveResult> {
  const db = getDb();
  // Merge repeated ids (keeps the first position, adds the quantities).
  const qtyById = new Map<string, number>();
  for (const l of input.lines)
    qtyById.set(l.id, Math.min(MAX_QTY, (qtyById.get(l.id) ?? 0) + l.qty));
  const ids = [...qtyById.keys()];
  const rows = await db.priceItem.findMany({
    where: { id: { in: ids }, visible: true, bookable: true, category: { visible: true } },
    include: { category: { select: { name: true } } },
  });
  if (rows.length !== ids.length) return { ok: false, reason: "items" };
  // Keep the customer's cart order, like the WhatsApp message.
  const byId = new Map(rows.map((r) => [r.id, r]));
  const lines = ids.map((id) => ({ item: byId.get(id)!, qty: qtyById.get(id)! }));

  const q = quote(lines);

  for (let attempt = 0; attempt < 4; attempt++) {
    const reference = newReference();
    try {
      await db.booking.create({
        data: {
          reference,
          name: input.name,
          phone: input.phone,
          fulfilment: input.fulfilment,
          address: input.fulfilment === "delivery" ? input.address : null,
          totalKobo: q.totalKobo,
          totalIsMinimum: q.isMinimum,
          note: input.note || null,
          ipHash,
          items: {
            create: lines.map(({ item: r, qty }) => ({
              priceItemId: r.id,
              categoryName: r.category.name,
              name: r.name,
              pricing: r.pricing,
              priceKobo: r.priceKobo,
              priceMaxKobo: r.priceMaxKobo,
              showPrice: r.showPrice,
              qty,
            })),
          },
        },
        select: { id: true },
      });
      return { ok: true, reference };
    } catch (error) {
      // Unique clash on the reference: try another code.
      if ((error as { code?: string }).code === "P2002") continue;
      throw error;
    }
  }
  return { ok: false, reason: "reference" };
}
