import "server-only";
import { booking as bookingSettings } from "@/content/site";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Quick filters shared by the overview tiles and the orders inbox, so a tile's number
 * always matches the list it opens.
 */
export const bookingFilters = {
  new: "New orders",
  today: "Placed today",
  open: "To fulfil",
  claimed: "Payments to check",
} as const;
export type BookingFilter = keyof typeof bookingFilters;

export function isBookingFilter(value: unknown): value is BookingFilter {
  return typeof value === "string" && value in bookingFilters;
}

/** The shop's date (YYYY-MM-DD) in its time zone. */
function shopDateKey(now: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: bookingSettings.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Shop "today" as midnight UTC of the shop's date (for display with timeZone: "UTC"). */
export function studioToday(now = new Date()) {
  return new Date(`${shopDateKey(now)}T00:00:00Z`);
}

/** The instant the shop's day started (Africa/Lagos is UTC+1 all year, no DST). */
export function shopDayStart(now = new Date()) {
  return new Date(studioToday(now).getTime() - 60 * 60 * 1000);
}

export function bookingFilterWhere(filter: BookingFilter, now = new Date()): Prisma.BookingWhereInput {
  switch (filter) {
    case "new":
      return { status: "NEW" };
    case "today":
      return { createdAt: { gte: shopDayStart(now) }, status: { not: "CANCELLED" } };
    case "open":
      return { status: "CONFIRMED" };
    case "claimed":
      return { paymentStatus: "CLAIMED", status: { not: "CANCELLED" } };
  }
}
