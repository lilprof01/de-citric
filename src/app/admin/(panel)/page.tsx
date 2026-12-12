import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/admin/skeleton";
import { booking as bookingSettings } from "@/content/site";
import { bookingStatusLabel } from "@/lib/booking-status";
import { cn, formatNaira } from "@/lib/utils";
import {
  type BookingFilter,
  bookingFilters,
  bookingFilterWhere,
  studioToday,
} from "@/server/admin/booking-filters";
import { ANY_ROLE, MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Overview" };

const LIST_LIMIT = 5;
const ACTIVITY_LIMIT = 8;

const todayFormat = new Intl.DateTimeFormat("en-NG", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC", // studioToday() is midnight UTC of the shop's date
});
const monthFormat = new Intl.DateTimeFormat("en-NG", { month: "long", timeZone: "UTC" });
const whenFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: bookingSettings.timeZone,
});

const sectionTitle = "text-[12px] font-semibold tracking-[0.22em] text-muted";
/** Hairline grid: the gap shows the border colour between tiles. */
const tileGrid = "grid gap-px border border-line bg-line";

export default async function AdminHome() {
  const user = await requireRole(ANY_ROLE, "/admin");
  const firstName = user.name.split(" ")[0];
  const isManager = MANAGERS.includes(user.role);

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Hello, {firstName}</h1>
        <p className="text-[15px] text-muted">{todayFormat.format(studioToday())}</p>
      </div>

      <Suspense fallback={<TilesSkeleton count={4} />}>
        <BookingTiles />
      </Suspense>

      <Suspense fallback={<ListSkeleton />}>
        <Agenda />
      </Suspense>

      {isManager && (
        <>
          <Suspense fallback={<TilesSkeleton count={3} />}>
            <MoneyThisMonth />
          </Suspense>
          <Suspense fallback={<TilesSkeleton count={3} />}>
            <SiteSummary />
          </Suspense>
          <Suspense fallback={<ListSkeleton />}>
            <RecentActivity />
          </Suspense>
        </>
      )}
    </div>
  );
}

// ---------- Orders (everyone) ----------

const tileOrder: BookingFilter[] = ["new", "today", "open", "claimed"];
const tileHint: Record<BookingFilter, string> = {
  new: "Waiting for a reply",
  today: "Since midnight",
  open: "Confirmed, not completed",
  claimed: "Customer says paid",
};

async function BookingTiles() {
  await requireRole(ANY_ROLE);
  const db = getDb();
  const now = new Date();
  const counts = await Promise.all(tileOrder.map((f) => db.booking.count({ where: bookingFilterWhere(f, now) })));

  return (
    <section aria-label="Orders at a glance" className={cn(tileGrid, "grid-cols-2 md:grid-cols-4")}>
      {tileOrder.map((f, i) => {
        const urgent = (f === "new" || f === "claimed") && counts[i] > 0;
        return (
          <Link
            key={f}
            href={`/admin/bookings?filter=${f}`}
            className="group flex flex-col gap-1 bg-bg p-5 transition-colors hover:bg-surface"
          >
            <span className={cn("font-display text-4xl", urgent && "text-accent-ink")}>{counts[i]}</span>
            <span className="text-[14px] group-hover:text-accent-ink">{bookingFilters[f]}</span>
            <span className="text-[13px] text-muted">{tileHint[f]}</span>
          </Link>
        );
      })}
    </section>
  );
}

async function Agenda() {
  await requireRole(ANY_ROLE);
  const db = getDb();
  const select = {
    id: true,
    reference: true,
    name: true,
    fulfilment: true,
    createdAt: true,
    status: true,
    items: { select: { name: true, qty: true }, orderBy: { id: "asc" as const } },
  };
  // Oldest first: the ones waiting longest come first.
  const [toConfirm, toFulfil] = await Promise.all([
    db.booking.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "asc" }, take: LIST_LIMIT, select }),
    db.booking.findMany({ where: { status: "CONFIRMED" }, orderBy: { createdAt: "asc" }, take: LIST_LIMIT, select }),
  ]);

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <AgendaList title="TO CONFIRM" rows={toConfirm} empty="No new orders." />
      <AgendaList title="TO FULFIL" rows={toFulfil} empty="Nothing waiting to be packed." />
    </div>
  );
}

type AgendaRow = {
  id: string;
  reference: string;
  name: string;
  fulfilment: "pickup" | "delivery";
  createdAt: Date;
  status: keyof typeof bookingStatusLabel;
  items: { name: string; qty: number }[];
};

function AgendaList({ title, rows, empty }: { title: string; rows: AgendaRow[]; empty: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className={sectionTitle}>{title}</h2>
      {rows.length === 0 ? (
        <p className="border-y border-line py-6 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {rows.map((b) => (
            <li key={b.id}>
              <Link
                href={`/admin/bookings?view=all&q=${encodeURIComponent(b.reference)}`}
                className="flex gap-4 py-3 transition-colors hover:text-accent-ink"
              >
                <span className="w-24 shrink-0 text-[14px] text-muted">
                  <span className="block">{whenFormat.format(b.createdAt)}</span>
                  {b.fulfilment === "delivery" ? "Delivery" : "Pickup"}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[15px]">{b.name}</span>
                  <span className="truncate text-[13px] text-muted">
                    {b.items.map((i) => `${i.qty} x ${i.name}`).join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- Managers only ----------

async function MoneyThisMonth() {
  await requireRole(MANAGERS);
  const today = studioToday();
  // Month bounds in shop time (Africa/Lagos = UTC+1, no DST).
  const hour = 60 * 60 * 1000;
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1) - hour);
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1) - hour);
  const inMonth = { createdAt: { gte: start, lt: end } };
  const db = getDb();

  const [paid, open, completed] = await Promise.all([
    db.booking.aggregate({
      where: { ...inMonth, paymentStatus: "RECEIVED", status: { not: "CANCELLED" } },
      _sum: { totalKobo: true },
      _count: true,
    }),
    db.booking.aggregate({
      where: { ...inMonth, status: { in: ["NEW", "CONFIRMED"] } },
      _sum: { totalKobo: true },
      _count: true,
    }),
    db.booking.count({ where: { ...inMonth, status: "COMPLETED" } }),
  ]);

  const orders = (n: number) => `${n} order${n === 1 ? "" : "s"}`;
  const tiles = [
    { value: formatNaira(paid._sum.totalKobo ?? 0), label: "Paid", hint: `${orders(paid._count)}, before delivery` },
    { value: formatNaira(open._sum.totalKobo ?? 0), label: "Open orders value", hint: orders(open._count) },
    { value: String(completed), label: "Orders completed", hint: "Marked Completed in Orders" },
  ];

  return (
    <section className="flex flex-col gap-3">
      <h2 className={sectionTitle}>{monthFormat.format(today).toUpperCase()} · BY ORDER DATE</h2>
      <div className={cn(tileGrid, "grid-cols-1 sm:grid-cols-3")}>
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col gap-1 bg-bg p-5">
            <span className="font-display text-3xl">{t.value}</span>
            <span className="text-[14px]">{t.label}</span>
            <span className="text-[13px] text-muted">{t.hint}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

async function SiteSummary() {
  await requireRole(MANAGERS);
  const db = getDb();
  const [categories, categoriesShown, products, productsShown, reviews, reviewsWaiting] = await Promise.all([
    db.category.count(),
    db.category.count({ where: { visible: true } }),
    db.priceItem.count(),
    db.priceItem.count({ where: { visible: true } }),
    db.review.count({ where: { status: "APPROVED" } }),
    db.review.count({ where: { status: "PENDING" } }),
  ]);

  const shown = (n: number, total: number) => (n === total ? "All on the site" : `${total - n} hidden`);
  const tiles: { value: number; label: string; hint: string; href?: string }[] = [
    { value: categoriesShown, label: "Categories", hint: shown(categoriesShown, categories), href: "/admin/categories" },
    { value: productsShown, label: "Products", hint: shown(productsShown, products), href: "/admin/prices" },
    {
      value: reviews,
      label: "Reviews",
      hint: reviewsWaiting ? `${reviewsWaiting} waiting for you` : "Showing on the site",
      href: "/admin/reviews",
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <h2 className={sectionTitle}>ON THE WEBSITE</h2>
      <div className={cn(tileGrid, "grid-cols-1 sm:grid-cols-3")}>
        {tiles.map((t) => {
          const body = (
            <>
              <span className="font-display text-3xl">{t.value}</span>
              <span className={cn("text-[14px]", t.href && "group-hover:text-accent-ink")}>{t.label}</span>
              <span className="text-[13px] text-muted">{t.hint}</span>
            </>
          );
          return t.href ? (
            <Link
              key={t.label}
              href={t.href}
              className="group flex flex-col gap-1 bg-bg p-5 transition-colors hover:bg-surface"
            >
              {body}
            </Link>
          ) : (
            <div key={t.label} className="flex flex-col gap-1 bg-bg p-5">
              {body}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Plain-English labels for ActivityLog actions; sign-ins are left out of the list. */
const activityLabel: Record<string, string> = {
  "booking.status": "changed an order status",
  "booking.payment": "updated a payment",
  "price.create": "added a product",
  "price.update": "edited a product",
  "price.delete": "deleted a product",
  "price.move": "reordered products",
  "category.create": "added a category",
  "category.update": "edited a category",
  "category.delete": "deleted a category",
  "category.move": "reordered categories",
  "image.upload": "uploaded a photo",
  "image.reset": "put a default photo back",
  "image.text": "edited a photo description",
  "review.create": "added a review",
  "review.update": "edited a review",
  "review.approve": "put a review on the site",
  "review.hide": "hid a review",
  "review.delete": "deleted a review",
  "review.move": "reordered reviews",
  "hours.update": "changed pickup hours",
  "settings.business.update": "changed shop details",
  "settings.bank.update": "changed bank details",
  "settings.notify.update": "changed the notification email",
  "user.create": "invited a team member",
  "user.role": "changed a team member's role",
  "auth.password.change": "changed their password",
  "auth.password.reset": "reset their password",
  "script.superadmin.create": "Setup script created a super admin",
  "script.superadmin.recover": "Setup script restored a super admin",
  "auth.invite.accept": "joined the team",
  "user.link.invite": "made an invite link",
  "user.link.reset": "made a password reset link",
  "user.activate": "turned a team member on",
  "user.deactivate": "turned a team member off",
};

/** The one detail worth showing next to an action: a name or a booking reference. */
function activitySubject(details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  const d = details as Record<string, unknown>;
  if (typeof d.reference === "string") return d.reference;
  if (typeof d.name === "string") return d.name;
  return null;
}

async function RecentActivity() {
  await requireRole(MANAGERS);
  const rows = await getDb().activityLog.findMany({
    where: { NOT: { action: { startsWith: "auth.login" } } },
    orderBy: { createdAt: "desc" },
    take: ACTIVITY_LIMIT,
    select: {
      id: true,
      action: true,
      details: true,
      createdAt: true,
      user: { select: { name: true } },
    },
  });

  return (
    <section className="flex flex-col gap-3">
      <h2 className={sectionTitle}>RECENT CHANGES</h2>
      {rows.length === 0 ? (
        <p className="border-y border-line py-6 text-[15px] text-muted">No changes yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {rows.map((r) => {
            const subject = activitySubject(r.details);
            return (
              <li key={r.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                <span className="w-32 shrink-0 text-[13px] text-muted">{whenFormat.format(r.createdAt)}</span>
                <span className="text-[15px]">
                  {/* Script entries have no user and carry their own subject. */}
                  {!r.action.startsWith("script.") && `${r.user?.name.split(" ")[0] ?? "Someone"} `}
                  {activityLabel[r.action] ?? r.action.replaceAll(".", " ")}
                  {subject && <span className="text-muted"> · {subject}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ---------- Skeletons ----------

function TilesSkeleton({ count }: { count: number }) {
  return (
    <div className={cn("grid gap-px", count === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 md:grid-cols-4")}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
      <Skeleton className="h-14" />
    </div>
  );
}
