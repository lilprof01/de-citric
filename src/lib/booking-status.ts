import type { BookingStatus, PaymentStatus } from "@/generated/prisma/enums";

/** Labels for the admin inbox. Plain module so server and client components can share it. */
export const bookingStatusLabel: Record<BookingStatus, string> = {
  NEW: "New",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  UNPAID: "Not paid",
  CLAIMED: "Says paid (check proof)",
  RECEIVED: "Received",
  REFUNDED: "Refunded",
};

/** Short chip text (the payment label "Says paid (check proof)" is too long for a chip). */
export const paymentChipLabel: Record<PaymentStatus, string> = {
  UNPAID: "Not paid",
  CLAIMED: "Says paid",
  RECEIVED: "Paid",
  REFUNDED: "Refunded",
};

const chip = "border px-2 py-0.5 text-[11px] font-semibold tracking-[0.14em] uppercase";

/** Colored chip classes, readable in light and dark mode. */
export const bookingStatusChip: Record<BookingStatus, string> = {
  NEW: `${chip} border-accent bg-accent text-on-accent`,
  CONFIRMED: `${chip} border-sky-600/40 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200`,
  COMPLETED: `${chip} border-emerald-600/40 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200`,
  CANCELLED: `${chip} border-line bg-surface text-muted line-through`,
};

export const paymentStatusChip: Record<PaymentStatus, string> = {
  UNPAID: `${chip} border-line text-muted`,
  CLAIMED: `${chip} border-amber-600/40 bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200`,
  RECEIVED: `${chip} border-emerald-600/40 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200`,
  REFUNDED: `${chip} border-slate-500/40 bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300`,
};
