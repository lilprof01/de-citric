"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/server/activity";
import { ANY_ROLE, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export type BookingActionResult = { error?: string };

const statusSchema = z.enum(["NEW", "CONFIRMED", "COMPLETED", "CANCELLED"]);
const paymentSchema = z.enum(["UNPAID", "CLAIMED", "RECEIVED", "REFUNDED"]);
const idSchema = z.string().min(1).max(64);

async function update(
  field: "status" | "paymentStatus",
  bookingId: unknown,
  value: unknown,
): Promise<BookingActionResult> {
  const me = await requireRole(ANY_ROLE, "/admin/bookings");
  const id = idSchema.safeParse(bookingId);
  const next = (field === "status" ? statusSchema : paymentSchema).safeParse(value);
  if (!id.success || !next.success) return { error: "That change isn't valid." };

  try {
    const db = getDb();
    const before = await db.booking.findUnique({
      where: { id: id.data },
      select: { status: true, paymentStatus: true, reference: true },
    });
    if (!before) return { error: "That order no longer exists." };
    if (before[field] === next.data) return {};

    await db.booking.update({
      where: { id: id.data },
      data: { [field]: next.data, handledById: me.id },
    });
    await logActivity({
      userId: me.id,
      action: field === "status" ? "booking.status" : "booking.payment",
      entity: "Booking",
      entityId: id.data,
      details: { reference: before.reference, from: before[field], to: next.data },
    });
    refresh();
    return {};
  } catch (error) {
    console.error("[bookings] update failed", error);
    return { error: "Couldn't save. Check your connection and try again." };
  }
}

export async function setBookingStatus(bookingId: string, status: string): Promise<BookingActionResult> {
  return update("status", bookingId, status);
}

export async function setPaymentStatus(bookingId: string, paymentStatus: string): Promise<BookingActionResult> {
  return update("paymentStatus", bookingId, paymentStatus);
}
