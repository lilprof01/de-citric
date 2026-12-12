"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import {
  setBookingStatus,
  setPaymentStatus,
  type BookingActionResult,
} from "@/app/admin/actions/bookings";
import type { BookingStatus, PaymentStatus } from "@/generated/prisma/enums";
import {
  bookingStatusChip,
  bookingStatusLabel,
  paymentChipLabel,
  paymentStatusChip,
  paymentStatusLabel,
} from "@/lib/booking-status";
import { type InboxParams, inboxHref, sortLabels } from "@/lib/booking-inbox";
import { cn } from "@/lib/utils";
import { inputClass } from "./styles";
import { FormMessage } from "./ui";

type Shown = { status: BookingStatus; paymentStatus: PaymentStatus };

/**
 * One order in the inbox. The colored chips beside pickup or delivery follow the status and payment
 * pickers at once; each change saves straight away and falls back if the save fails.
 */
export function BookingCard({
  id,
  status,
  paymentStatus,
  when,
  reference,
  children,
  footer,
}: {
  id: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  when: string;
  reference: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [shown, setShown] = useOptimistic({ status, paymentStatus }, (cur: Shown, patch: Partial<Shown>) => ({
    ...cur,
    ...patch,
  }));

  const save = (patch: Partial<Shown>, run: () => Promise<BookingActionResult>) => {
    setError(undefined);
    startTransition(async () => {
      setShown(patch);
      const res = await run();
      if (res.error) setError(res.error);
    });
  };

  return (
    <li className="flex flex-col gap-4 py-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-[17px]">{when}</p>
          <span className={bookingStatusChip[shown.status]}>{bookingStatusLabel[shown.status]}</span>
          <span className={paymentStatusChip[shown.paymentStatus]}>{paymentChipLabel[shown.paymentStatus]}</span>
        </div>
        <p className="font-mono text-[14px] text-muted">{reference}</p>
      </div>

      {children}

      <div className="flex flex-col gap-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-muted">Order</span>
            <select
              value={shown.status}
              disabled={pending}
              onChange={(e) => {
                const v = e.target.value as BookingStatus;
                save({ status: v }, () => setBookingStatus(id, v));
              }}
              className={inputClass}
            >
              {(Object.keys(bookingStatusLabel) as BookingStatus[]).map((s) => (
                <option key={s} value={s}>
                  {bookingStatusLabel[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-muted">Payment</span>
            <select
              value={shown.paymentStatus}
              disabled={pending}
              onChange={(e) => {
                const v = e.target.value as PaymentStatus;
                save({ paymentStatus: v }, () => setPaymentStatus(id, v));
              }}
              className={inputClass}
            >
              {(Object.keys(paymentStatusLabel) as PaymentStatus[]).map((s) => (
                <option key={s} value={s}>
                  {paymentStatusLabel[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FormMessage error={error} />
      </div>

      {footer}
    </li>
  );
}

/**
 * Search box and filters. Everything lives in the URL, but changes are client navigations
 * (router.replace), so the page never reloads and the search box keeps focus. Typing searches
 * after a short pause; clearing the box brings the full list back.
 */
export function BookingToolbar({ params }: { params: InboxParams }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(params.q);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The picks show at once and stack: a second change made before the first navigation lands
  // builds on it instead of on the old URL.
  const [shown, setShown] = useOptimistic(params);
  const latest = useRef(shown);
  useEffect(() => {
    latest.current = shown;
  });

  const go = (patch: Partial<InboxParams>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    startTransition(() => {
      setShown(next);
      router.replace(inboxHref(next), { scroll: false });
    });
  };

  // A tab or "Show all" link can change q from outside: keep the box in step, but never
  // overwrite what she is typing (a trailing space would vanish mid-word).
  const [seenQ, setSeenQ] = useState(params.q);
  if (params.q !== seenQ) {
    setSeenQ(params.q);
    if (text.trim().slice(0, 60) !== params.q) setText(params.q);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const onType = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go({ q: value.trim().slice(0, 60) }), 300);
  };

  const selectClass = cn(inputClass, "h-10 text-[15px]");

  return (
    <div className="flex flex-col gap-3" data-pending={pending || undefined}>
      <div className="relative">
        <input
          type="search"
          value={text}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              clearTimeout(timer.current);
              go({ q: text.trim().slice(0, 60) });
            }
          }}
          placeholder="Search reference, name or phone"
          aria-label="Search bookings"
          className={cn(inputClass, "h-10 pr-10 [&::-webkit-search-cancel-button]:hidden")}
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              clearTimeout(timer.current);
              setText("");
              go({ q: "" });
            }}
            aria-label="Clear search"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-muted">Order status</span>
          <select
            value={shown.status ?? ""}
            onChange={(e) => go({ status: (e.target.value || null) as BookingStatus | null })}
            className={selectClass}
          >
            <option value="">All</option>
            {(Object.keys(bookingStatusLabel) as BookingStatus[]).map((s) => (
              <option key={s} value={s}>
                {bookingStatusLabel[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-muted">Payment</span>
          <select
            value={shown.payment ?? ""}
            onChange={(e) => go({ payment: (e.target.value || null) as PaymentStatus | null })}
            className={selectClass}
          >
            <option value="">All</option>
            {(Object.keys(paymentStatusLabel) as PaymentStatus[]).map((s) => (
              <option key={s} value={s}>
                {paymentChipLabel[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] text-muted">Sort</span>
          <select
            value={shown.sort ?? ""}
            onChange={(e) => go({ sort: e.target.value || null })}
            className={selectClass}
          >
            <option value="">Default</option>
            {(Object.keys(sortLabels) as (keyof typeof sortLabels)[]).map((s) => (
              <option key={s} value={s}>
                {sortLabels[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="h-4 text-[13px] text-muted">
        {pending ? "Updating…" : ""}
      </p>
    </div>
  );
}
