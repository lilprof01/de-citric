import "server-only";
import type { Role } from "@/generated/prisma/enums";
import { formatPhone } from "@/lib/phone";
import { roleLabel } from "@/lib/roles";
import { formatNaira } from "@/lib/utils";
import type { Mail } from "./send";

// Site palette (light theme). Fonts fall back to the system ones in most mail apps.
const C = {
  bg: "#f8f4f9",
  card: "#ffffff",
  surface: "#efe7f3",
  ink: "#1a1220",
  muted: "#5f5268",
  line: "#dacde2",
  accent: "#9b6fc4",
  onAccent: "#1d0f2a",
  accentInk: "#5b2d86",
};
const DISPLAY = `'Italiana','Didot',Georgia,serif`;
const SANS = `'Jost',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

type Row = [label: string, value: string, href?: string];

type Block =
  | { p: string; muted?: boolean }
  /** Label/value rows in a tinted box (values are plain text, optionally a link). */
  | { rows: Row[] }
  | { quote: string };

type Layout = {
  studio: string;
  eyebrow: string;
  title: string;
  blocks: Block[];
  action: { label: string; url: string };
  after?: string;
};

function renderHtml(l: Layout): string {
  const e = escapeHtml;
  const body = l.blocks
    .map((b) => {
      if ("p" in b) {
        return `<p style="margin:0 0 16px;font-size:${b.muted ? 14 : 16}px;line-height:1.6;color:${b.muted ? C.muted : C.ink}">${e(b.p)}</p>`;
      }
      if ("quote" in b) {
        return `<p style="margin:0 0 16px;padding:4px 0 4px 16px;border-left:3px solid ${C.accent};font-size:16px;line-height:1.6;color:${C.ink};white-space:pre-line">${e(b.quote)}</p>`;
      }
      const rows = b.rows
        .map(
          ([k, v, href]) =>
            `<tr><td style="padding:6px 12px 6px 0;font-size:13px;color:${C.muted};vertical-align:top;white-space:nowrap">${e(k)}</td><td style="padding:6px 0;font-size:15px;color:${C.ink};vertical-align:top;white-space:pre-line;word-break:break-word">${href ? `<a href="${e(href)}" style="color:${C.accentInk}">${e(v)}</a>` : e(v)}</td></tr>`,
        )
        .join("");
      return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px;background:${C.surface};border-radius:14px"><tr><td style="padding:12px 16px"><table role="presentation" cellspacing="0" cellpadding="0">${rows}</table></td></tr></table>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:${C.bg};font-family:${SANS};color:${C.ink}"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.bg}"><tr><td align="center" style="padding:32px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:${C.card};border:1px solid ${C.line};border-radius:20px"><tr><td style="padding:28px 22px"><p style="margin:0 0 24px;font-family:${DISPLAY};font-size:22px;letter-spacing:0.04em;color:${C.ink}">${e(l.studio)}</p><p style="margin:0 0 8px;font-size:12px;letter-spacing:0.18em;color:${C.accentInk}">${e(l.eyebrow.toUpperCase())}</p><h1 style="margin:0 0 20px;font-family:${DISPLAY};font-weight:400;font-size:30px;line-height:1.2;color:${C.ink}">${e(l.title)}</h1>${body}<a href="${e(l.action.url)}" style="display:inline-block;margin:4px 0 0;background:${C.accent};color:${C.onAccent};text-decoration:none;font-size:14px;letter-spacing:0.12em;font-weight:600;padding:14px 24px;border-radius:999px">${e(l.action.label.toUpperCase())}</a>${l.after ? `<p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:${C.muted}">${e(l.after)}</p>` : ""}<p style="margin:28px 0 0;padding-top:16px;border-top:1px solid ${C.line};font-size:12px;line-height:1.6;color:${C.muted}">If the button does not work, copy this link into your browser:<br><span style="word-break:break-all">${e(l.action.url)}</span></p></td></tr></table></td></tr></table></body></html>`;
}

function renderText(l: Layout): string {
  const parts = [l.title, ""];
  for (const b of l.blocks) {
    if ("p" in b) parts.push(b.p, "");
    else if ("quote" in b) parts.push(`"${b.quote}"`, "");
    else parts.push(...b.rows.map(([k, v]) => `${k}: ${v.replace(/\n/g, "\n  ")}`), "");
  }
  parts.push(`${l.action.label}: ${l.action.url}`);
  if (l.after) parts.push("", l.after);
  parts.push("", `${l.studio}`);
  return parts.join("\n");
}

function build(subject: string, layout: Layout): Omit<Mail, "to"> {
  return { subject, html: renderHtml(layout), text: renderText(layout) };
}

// ---------------------------------------------------------------- orders

export type BookingMail = {
  reference: string;
  name: string;
  phoneE164: string;
  fulfilment: "pickup" | "delivery";
  address: string | null;
  items: { name: string; qty: number; price: string }[];
  totalKobo: number;
  totalIsMinimum: boolean;
  note: string | null;
};

export function newBookingMail(studio: string, b: BookingMail, inboxUrl: string) {
  const total = `${b.totalIsMinimum ? "from " : ""}${formatNaira(b.totalKobo)}`;
  const wa = `https://wa.me/${b.phoneE164.replace(/^\+/, "")}`;
  const count = b.items.reduce((sum, i) => sum + i.qty, 0);
  const rows: Row[] = [
    ["Name", b.name],
    ["Phone", formatPhone(b.phoneE164), `tel:${b.phoneE164}`],
    ["WhatsApp", wa, wa],
    ["Pickup or delivery", b.fulfilment === "delivery" ? `Delivery to ${b.address ?? ""}` : "Pickup"],
    ["Products", b.items.map((i) => `${i.qty} x ${i.name}  ${i.price}`).join("\n")],
    ["Total", b.fulfilment === "delivery" ? `${total} + delivery` : total],
  ];
  if (b.note) rows.push(["Note", b.note]);
  rows.push(["Reference", b.reference]);

  return build(
    `New order ${b.reference}: ${firstName(b.name)}, ${count} item${count === 1 ? "" : "s"}, ${b.fulfilment}`,
    {
      studio,
      eyebrow: "New order",
      title: "New order",
      blocks: [{ rows }, { p: "They will send their payment proof on WhatsApp.", muted: true }],
      action: { label: "Open orders", url: inboxUrl },
    },
  );
}

// ---------------------------------------------------------------- reviews

export type ReviewMail = { author: string; service: string | null; rating: number; body: string | null };

export function newReviewMail(studio: string, r: ReviewMail, reviewsUrl: string) {
  const stars = `${r.rating} ${r.rating === 1 ? "star" : "stars"}`;
  const blocks: Block[] = [
    { p: `${r.author} left a ${r.rating}-star review${r.service ? ` for ${r.service}` : ""}:` },
  ];
  if (r.body) blocks.push({ quote: r.body });
  blocks.push({ p: "It isn't on the site until you approve it.", muted: true });

  return build(`New review waiting: ${stars} from ${r.author}`, {
    studio,
    eyebrow: "New review",
    title: "A review is waiting for you",
    blocks,
    action: { label: "Review it", url: reviewsUrl },
  });
}

// ---------------------------------------------------------------- accounts

export function inviteMail(studio: string, to: { name: string; role: Role }, inviter: string, url: string) {
  return build(`You're invited to the ${studio} admin`, {
    studio,
    eyebrow: "Invitation",
    title: `Hi ${firstName(to.name)},`,
    blocks: [{ p: `${inviter} added you to the ${studio} admin as ${roleLabel[to.role]}.` }],
    action: { label: "Set your password", url },
    after: "This link works once and expires in 24 hours. Not expecting this? You can ignore this email.",
  });
}

export function resetMail(studio: string, to: { name: string }, url: string) {
  const short = studio.split(/\s+/)[0] || studio;
  return build(`Reset your ${short} admin password`, {
    studio,
    eyebrow: "Password reset",
    title: `Hi ${firstName(to.name)},`,
    blocks: [{ p: "Here is your link to set a new password." }],
    action: { label: "Set a new password", url },
    after: "This link works once and expires in 1 hour. Not expecting this? You can ignore this email.",
  });
}

// ---------------------------------------------------------------- bank details

export type BankDetails = { bankName: string; accountNumber: string; accountName: string };

const masked = (n: string) => (n.length > 4 ? `****${n.slice(-4)}` : n);

export function bankChangedMail(
  studio: string,
  change: { by: string; at: Date; timeZone: string; before: BankDetails | null; after: BankDetails },
  settingsUrl: string,
) {
  const tz = change.timeZone;
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "numeric", month: "short", year: "numeric" });
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  const clock = time.format(change.at).replace(/[\s ]*([ap])\.?m\.?$/i, (_, x: string) => `${x.toLowerCase()}m`);
  const at = `${day.format(change.at)} at ${clock}`;
  const rows: Row[] = [];
  if (change.before) {
    rows.push([
      "Before",
      `${change.before.bankName}, ${masked(change.before.accountNumber)}, ${change.before.accountName}`,
    ]);
  }
  rows.push(["Now", `${change.after.bankName}, ${change.after.accountNumber}, ${change.after.accountName}`]);

  return build(`Bank details changed on ${studio}`, {
    studio,
    eyebrow: "Security notice",
    title: "Bank details changed",
    blocks: [{ p: `${change.by} changed the deposit bank details on ${at}.` }, { rows }],
    action: { label: "Check settings", url: settingsUrl },
    after: "Not you? Sign in, change them back and change your password.",
  });
}
