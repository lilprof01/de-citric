import type { Metadata } from "next";
import Link from "next/link";
import {
  AddReviewForm,
  ApprovedList,
  ModerationList,
  type ReviewView,
  ServiceSuggestions,
} from "@/components/admin/reviews-editor";
import { labelClass } from "@/components/admin/styles";
import { booking as bookingSettings } from "@/content/site";
import { deliveryUrl } from "@/lib/media";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { reviewServiceNames } from "@/server/reviews";

export const metadata: Metadata = { title: "Reviews" };

const sentFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: bookingSettings.timeZone,
});

export default async function ReviewsPage() {
  await requireRole(MANAGERS, "/admin/reviews");
  const [rows, services] = await Promise.all([
    getDb().review.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        author: true,
        service: true,
        body: true,
        rating: true,
        status: true,
        source: true,
        createdAt: true,
        image: { select: { url: true } },
      },
    }),
    reviewServiceNames(),
  ]);

  const view = (r: (typeof rows)[number]): ReviewView => ({
    id: r.id,
    author: r.author,
    service: r.service ?? "",
    body: r.body,
    rating: r.rating,
    source: r.source,
    image: r.image ? deliveryUrl(r.image.url) : null,
    sent: sentFormat.format(r.createdAt),
  });
  // Waiting and hidden: newest first. On the site: site order (rows already come that way).
  const newestFirst = (status: (typeof rows)[number]["status"]) =>
    rows
      .filter((r) => r.status === status)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(view);
  const pending = newestFirst("PENDING");
  const approved = rows.filter((r) => r.status === "APPROVED").map(view);
  const hidden = newestFirst("REJECTED");

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Reviews</h1>
        <p className="text-[15px] text-muted">
          Reviews from the website wait here until you show them. Customers can leave one at{" "}
          <Link href="/review" target="_blank" rel="noopener" className="text-accent-ink underline underline-offset-4">
            decitric.com.ng/review
          </Link>
          : send them the link after their order arrives.
        </p>
      </div>
      <ServiceSuggestions services={services} />

      <section className="flex flex-col gap-5">
        <h2 className={labelClass}>WAITING FOR YOU{pending.length > 0 && ` (${pending.length})`}</h2>
        {pending.length ? (
          <ModerationList reviews={pending} kind="pending" />
        ) : (
          <p className="text-[15px] text-muted">No new reviews to check.</p>
        )}
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className={labelClass}>ON THE SITE</h2>
          <p className="text-[14px] text-muted">
            In the order they scroll past. Tap a review to edit it. Changes show on the site straight away.
          </p>
        </div>
        {approved.length ? (
          <ApprovedList reviews={approved} />
        ) : (
          <p className="text-[15px] text-muted">No reviews on the site yet.</p>
        )}
      </section>

      {hidden.length > 0 && (
        <section className="flex flex-col gap-5">
          <h2 className={labelClass}>HIDDEN</h2>
          <ModerationList reviews={hidden} kind="hidden" />
        </section>
      )}

      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className={labelClass}>ADD A REVIEW</h2>
          <p className="text-[14px] text-muted">
            A review a client sent you elsewhere. Type it in, or add a screenshot of it.
          </p>
        </div>
        <AddReviewForm />
      </section>
    </div>
  );
}
