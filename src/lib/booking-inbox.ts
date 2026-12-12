import type { BookingStatus, PaymentStatus } from "@/generated/prisma/enums";

/** Orders inbox URL state. Plain module so the server page and the client toolbar share it. */
export type InboxParams = {
  view: string;
  q: string;
  filter: string | null;
  status: BookingStatus | null;
  payment: PaymentStatus | null;
  sort: string | null;
};

export const sortLabels = {
  sent: "Newest first",
  oldest: "Oldest first",
} as const;

export function inboxHref(p: Partial<InboxParams>) {
  const sp = new URLSearchParams();
  if (p.view) sp.set("view", p.view);
  if (p.filter) sp.set("filter", p.filter);
  if (p.status) sp.set("status", p.status);
  if (p.payment) sp.set("payment", p.payment);
  if (p.sort) sp.set("sort", p.sort);
  if (p.q) sp.set("q", p.q);
  const s = sp.toString();
  return `/admin/bookings${s ? `?${s}` : ""}`;
}
