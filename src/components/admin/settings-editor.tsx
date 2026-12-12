"use client";

import {
  updateBankDetails,
  updateBusiness,
  updateNotifyEmail,
  updateOpeningHours,
} from "@/app/admin/actions/settings";
import { hhmm } from "@/lib/hours";
import { formatPhone } from "@/lib/phone";
import { Checkbox, EditorForm } from "./editor";
import { inputClass } from "./styles";
import { Field } from "./ui";

export type SettingsRow = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  owner: string;
  ownerAlias: string;
  phoneE164: string;
  whatsapp: string;
  email: string | null;
  instagramHandle: string;
  tiktokHandle: string;
  tiktokLikes: string;
  addressLines: string[];
  mapQuery: string;
  lat: number;
  lng: number;
  mapUrl: string;
  areaServed: string[];
  googleBusinessUrl: string | null;
  bankName: string;
  accountNumber: string;
  accountName: string;
};

export type HoursRow = { weekday: number; opensMin: number; closesMin: number; closed: boolean };

const textarea = `${inputClass} h-auto py-3`;

export function BusinessForm({ s }: { s: SettingsRow }) {
  return (
    <EditorForm action={updateBusiness} submitLabel="SAVE DETAILS">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Business name">
          <input name="name" required maxLength={60} defaultValue={s.name} className={inputClass} />
        </Field>
        <Field label="Short name" hint="Used in short phrases, e.g. “Hi De-citric”.">
          <input name="shortName" required maxLength={30} defaultValue={s.shortName} className={inputClass} />
        </Field>
      </div>
      <Field label="Tagline">
        <input name="tagline" required maxLength={80} defaultValue={s.tagline} className={inputClass} />
      </Field>
      <Field label="Description" hint="Shown to Google and when the link is shared.">
        <textarea name="description" required maxLength={300} rows={3} defaultValue={s.description} className={textarea} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Owner's full name">
          <input name="owner" required maxLength={80} defaultValue={s.owner} className={inputClass} />
        </Field>
        <Field label="Owner known as">
          <input name="ownerAlias" required maxLength={30} defaultValue={s.ownerAlias} className={inputClass} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone number">
          <input name="phone" type="tel" required defaultValue={formatPhone(s.phoneE164)} className={inputClass} />
        </Field>
        <Field label="WhatsApp number" hint="Bookings are sent here.">
          <input name="whatsapp" type="tel" required defaultValue={formatPhone(`+${s.whatsapp}`)} className={inputClass} />
        </Field>
      </div>
      <Field label="Email (optional)" hint="Leave empty to hide the email on the site.">
        <input name="email" type="email" maxLength={120} defaultValue={s.email ?? ""} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Instagram username">
          <input name="instagram" required defaultValue={s.instagramHandle} className={inputClass} />
        </Field>
        <Field label="TikTok username">
          <input name="tiktok" required defaultValue={s.tiktokHandle} className={inputClass} />
        </Field>
        <Field label="TikTok likes" hint="e.g. 64K+">
          <input name="tiktokLikes" required maxLength={12} defaultValue={s.tiktokLikes} className={inputClass} />
        </Field>
      </div>
      <Field
        label="Google Business Profile link (optional)"
        hint="Once Google approves your profile, open it, tap Share, copy the link and paste it here. It helps Google connect this site to your listing."
      >
        <input
          name="googleBusinessUrl"
          type="url"
          maxLength={300}
          placeholder="https://share.google/..."
          defaultValue={s.googleBusinessUrl ?? ""}
          className={inputClass}
        />
      </Field>
      <Field label="Address" hint="One line each, up to 4 lines.">
        <textarea name="addressLines" required rows={3} defaultValue={s.addressLines.join("\n")} className={textarea} />
      </Field>
      <Field label="Areas served" hint="One place per line.">
        <textarea name="areaServed" required rows={4} defaultValue={s.areaServed.join("\n")} className={textarea} />
      </Field>
      <details className="flex flex-col gap-5">
        <summary className="cursor-pointer text-[14px] text-muted">Map settings</summary>
        <div className="mt-5 flex flex-col gap-5">
          <Field label="Google Maps link">
            <input name="mapUrl" required defaultValue={s.mapUrl} className={inputClass} />
          </Field>
          <Field label="Map search text" hint="What the embedded map searches for.">
            <input name="mapQuery" required maxLength={150} defaultValue={s.mapQuery} className={inputClass} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Latitude">
              <input name="lat" inputMode="decimal" required defaultValue={String(s.lat)} className={inputClass} />
            </Field>
            <Field label="Longitude">
              <input name="lng" inputMode="decimal" required defaultValue={String(s.lng)} className={inputClass} />
            </Field>
          </div>
        </div>
      </details>
    </EditorForm>
  );
}

export function NotifyForm({ notifyEmail }: { notifyEmail: string | null }) {
  return (
    <EditorForm action={updateNotifyEmail} submitLabel="SAVE">
      <Field
        label="Notification email (optional)"
        hint="New bookings and reviews waiting for approval are emailed here, as well as to every super admin and admin. Never shown on the site."
      >
        <input
          name="notifyEmail"
          type="email"
          maxLength={120}
          autoComplete="off"
          defaultValue={notifyEmail ?? ""}
          className={inputClass}
        />
      </Field>
    </EditorForm>
  );
}

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function HoursForm({ hours }: { hours: HoursRow[] }) {
  return (
    <EditorForm action={updateOpeningHours} submitLabel="SAVE HOURS">
      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {WEEK.map((weekday) => {
          const day = hours.find((h) => h.weekday === weekday) ?? {
            weekday,
            opensMin: 480,
            closesMin: 1200,
            closed: false,
          };
          return (
            <li key={weekday} className="grid grid-cols-2 items-center gap-3 py-3 sm:grid-cols-[8rem_1fr_1fr_auto]">
              <span className="col-span-2 text-[15px] sm:col-span-1">{DAY_NAMES[weekday]}</span>
              <label className="flex flex-col gap-1">
                <span className="text-[13px] text-muted">Opens</span>
                <input name={`opens-${weekday}`} type="time" step={900} defaultValue={hhmm(day.opensMin)} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[13px] text-muted">Closes</span>
                <input name={`closes-${weekday}`} type="time" step={900} defaultValue={hhmm(day.closesMin)} className={inputClass} />
              </label>
              <div className="col-span-2 sm:col-span-1 sm:pt-5">
                <Checkbox name={`closed-${weekday}`} label="Closed" defaultChecked={day.closed} />
              </div>
            </li>
          );
        })}
      </ul>
    </EditorForm>
  );
}

export function BankForm({ s }: { s: SettingsRow }) {
  return (
    <EditorForm action={updateBankDetails} submitLabel="CHANGE BANK DETAILS" pendingLabel="CHECKING…" resetOnSuccess>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Bank name">
          <input name="bankName" required maxLength={60} defaultValue={s.bankName} className={inputClass} />
        </Field>
        <Field label="Account number">
          <input name="accountNumber" inputMode="numeric" required maxLength={13} defaultValue={s.accountNumber} className={inputClass} />
        </Field>
      </div>
      <Field label="Account name">
        <input name="accountName" required maxLength={80} defaultValue={s.accountName} className={inputClass} />
      </Field>
      <Field label="Your password" hint="Customers pay for orders to this account, so changing it needs your password.">
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
    </EditorForm>
  );
}
