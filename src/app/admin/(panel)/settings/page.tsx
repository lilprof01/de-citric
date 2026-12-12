import type { Metadata } from "next";
import { BankForm, BusinessForm, HoursForm, NotifyForm } from "@/components/admin/settings-editor";
import { labelClass } from "@/components/admin/styles";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { getDb } from "@/server/db";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireRole(MANAGERS, "/admin/settings");
  const db = getDb();
  const [settings, hours] = await Promise.all([
    db.businessSettings.findUnique({ where: { id: 1 }, omit: { updatedAt: true } }),
    db.openingHours.findMany({ orderBy: { weekday: "asc" }, omit: { updatedAt: true } }),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl md:text-5xl">Settings</h1>
        <p className="text-[15px] text-muted">
          Shop details, pickup hours and where orders are paid. Changes show on the site
          straight away.
        </p>
      </div>

      {!settings ? (
        <p role="alert" className="text-[15px] text-red-700 dark:text-red-400">
          The settings row is missing. Run the seed (pnpm db:seed) against this database first.
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <h2 className={labelClass}>PICKUP HOURS</h2>
              <p className="text-[14px] text-muted">
                When customers can pick up their orders. Shown on the site and in the order form.
              </p>
            </div>
            <HoursForm hours={hours} />
          </section>

          <section className="flex flex-col gap-5">
            <h2 className={labelClass}>BANK DETAILS FOR PAYMENTS</h2>
            <BankForm s={settings} />
          </section>

          <section className="flex flex-col gap-5">
            <h2 className={labelClass}>EMAIL NOTIFICATIONS</h2>
            <NotifyForm notifyEmail={settings.notifyEmail} />
          </section>

          <section className="flex flex-col gap-5">
            <h2 className={labelClass}>SHOP DETAILS</h2>
            <BusinessForm s={settings} />
          </section>
        </>
      )}
    </div>
  );
}
