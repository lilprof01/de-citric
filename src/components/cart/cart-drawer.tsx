"use client";

import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ArrowLeft, ArrowRight, Check, Copy, Landmark, ShoppingBag, Trash2, X } from "lucide-react";
import { createBooking } from "@/app/actions/booking";
import { WhatsAppIcon } from "@/components/icons";
import {
  itemPriceLabel,
  orderWhatsappLink,
  quote,
  type Fulfilment,
  type OrderDetails,
} from "@/lib/booking";
import { pickup } from "@/content/site";
import { hoursPhrase } from "@/lib/hours";
import { normalizePhone } from "@/lib/phone";
import { cn, formatNaira } from "@/lib/utils";
import { QtyStepper } from "./cart-buttons";
import { useCart } from "./cart-provider";

const label = "text-[11px] font-medium tracking-[0.24em] text-accent-ink uppercase";
const input =
  "border border-line bg-bg px-4 text-[16px] outline-none transition-colors placeholder:text-muted/70 focus:border-accent";
const primary =
  "inline-flex h-14 w-full items-center justify-center gap-3 bg-accent px-8 text-[12px] font-semibold tracking-[0.22em] text-on-accent transition-colors duration-300 hover:bg-ink hover:text-bg";
const secondary =
  "inline-flex h-14 items-center justify-center gap-2 border border-ink/20 px-6 text-[12px] font-medium tracking-[0.2em] transition-colors hover:border-accent";

type Step = "cart" | "details" | "pay" | "sent";

const titles: Record<Step, [string, string]> = {
  cart: ["Your cart", "Your order."],
  details: ["Checkout", "Your details."],
  pay: ["Almost done", "Pay and send."],
  sent: ["Order sent", "Thank you."],
};

/** Right-side sheet on larger screens, bottom sheet on phones. */
export function CartDrawer() {
  const { open, setOpen } = useCart();
  const lenis = useLenis();

  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    return () => lenis?.start();
  }, [open, lenis]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-night/70 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-[61] flex max-h-[94dvh] flex-col bg-bg text-ink shadow-[0_-20px_60px_rgba(0,0,0,0.3)] duration-500 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom md:inset-y-0 md:right-0 md:left-auto md:max-h-none md:w-[min(480px,100vw)] md:border-l md:border-line md:data-[state=closed]:slide-out-to-right md:data-[state=open]:slide-in-from-right"
        >
          {open && <CartFlow onClose={() => setOpen(false)} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CartFlow({ onClose }: { onClose: () => void }) {
  const { lines, config, pickupHours, remove, clear } = useCart();
  const q = quote(lines);
  const from = q.isMinimum ? "from " : "";

  const [step, setStep] = useState<Step>("cart");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfilment, setFulfilment] = useState<Fulfilment>(pickup.enabled ? "pickup" : "delivery");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  /** Honeypot: hidden from people, bots fill it in. */
  const [website, setWebsite] = useState("");
  /** Reference of the saved order, once the background save returns. */
  const [reference, setReference] = useState<string | undefined>();
  /** The order as sent: the WhatsApp link keeps working after DONE empties the cart. */
  const [sent, setSent] = useState<OrderDetails | null>(null);
  /** What was last sent to the server, so BACK then CONTINUE without changes doesn't save twice. */
  const sentKey = useRef<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const phoneOk = normalizePhone(phone) !== null;
  const addressOk = fulfilment === "pickup" || address.trim().length >= 5;
  const missing = [
    name.trim().length < 2 && "your name",
    !phoneOk && "your phone number",
    !addressOk && "a delivery address",
  ].filter(Boolean) as string[];
  const details: OrderDetails = { lines, name, fulfilment, address, note, reference };

  /**
   * Moves on at once and saves in the background (not on the WhatsApp tap: waiting for a
   * request before opening WhatsApp gets it blocked on iOS Safari). If the save fails or is
   * slow, the WhatsApp message just has no reference.
   */
  const continueToPay = () => {
    setStep("pay");
    const payload = {
      lines: lines.map((l) => ({ id: l.item.id, qty: l.qty })),
      fulfilment,
      address: fulfilment === "delivery" ? address.trim() : "",
      name: name.trim(),
      phone,
      note: note.trim(),
      website,
    };
    const key = JSON.stringify(payload);
    if (key === sentKey.current) return;
    sentKey.current = key;
    setReference(undefined);
    createBooking(payload)
      .then((res) => {
        if (sentKey.current === key && res.reference) setReference(res.reference);
      })
      .catch(() => {
        /* network or server error: the flow carries on without a reference */
      });
  };

  const finish = () => {
    clear();
    onClose();
  };

  // The cart can empty under the flow (another tab, a removed product): go back to it.
  const empty = lines.length === 0 && step !== "sent";
  const shown: Step = empty ? "cart" : step;

  return (
    <>
      <header className="flex items-start justify-between gap-6 border-b border-line px-5 py-5 sm:px-8 sm:py-6">
        <div className="flex flex-col gap-1">
          <span className={label}>{titles[shown][0]}</span>
          <Dialog.Title className="font-display text-[30px] leading-none sm:text-[36px]">
            {titles[shown][1]}
          </Dialog.Title>
        </div>
        <Dialog.Close
          aria-label="Close cart"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
        >
          <X className="size-4" />
        </Dialog.Close>
      </header>

      <div ref={bodyRef} data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain">
        {empty ? (
          <div className="flex flex-col items-start gap-4 px-5 py-10 sm:px-8">
            <ShoppingBag className="size-8 text-muted" aria-hidden />
            <p className="text-[16px] text-muted">
              Your cart is empty. Tap Add on any product to start your order.
            </p>
          </div>
        ) : shown === "cart" ? (
          <ul className="flex flex-col divide-y divide-line px-5 sm:px-8">
            {lines.map(({ item }) => (
              <li key={item.id} className="flex flex-col gap-3 py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-display text-[22px] leading-tight">{item.name}</span>
                    <span className="text-[13px] text-muted">{itemPriceLabel(item)} each</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <QtyStepper id={item.id} name={item.name} size="sm" />
              </li>
            ))}
          </ul>
        ) : shown === "details" ? (
          <div className="flex flex-col gap-6 px-5 py-6 sm:px-8">
            <label className="flex flex-col gap-2">
              <span className="text-[14px]">Your name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={60}
                className={cn(input, "h-12")}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[14px]">Phone number</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={30}
                placeholder="e.g. 0803 123 4567"
                className={cn(input, "h-12")}
              />
            </label>
            {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
            <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
              <label>
                Website
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>
            {pickup.enabled ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-[14px]">Pickup or delivery</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["pickup", "delivery"] as const).map((f) => (
                    <label
                      key={f}
                      className={cn(
                        "flex h-12 cursor-pointer items-center justify-center border text-[14px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                        fulfilment === f
                          ? "border-accent bg-accent text-on-accent"
                          : "border-line hover:border-accent",
                      )}
                    >
                      <input
                        type="radio"
                        name="fulfilment"
                        value={f}
                        checked={fulfilment === f}
                        onChange={() => setFulfilment(f)}
                        className="sr-only"
                      />
                      {f === "pickup" ? "Pickup" : "Delivery"}
                    </label>
                  ))}
                </div>
                <p className="text-[13px] text-muted">
                  {fulfilment === "pickup"
                    ? `Pickup in ${pickup.area} only, ${hoursPhrase(pickupHours).text}. We send the address on WhatsApp.`
                    : "The delivery fee depends on your area and is confirmed on WhatsApp."}
                </p>
              </fieldset>
            ) : (
              <p className="text-[13px] text-muted">
                We deliver across Nigeria. The delivery fee depends on your area and is confirmed on
                WhatsApp.
              </p>
            )}
            {fulfilment === "delivery" && (
              <label className="flex flex-col gap-2">
                <span className="text-[14px]">Delivery address</span>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                  rows={3}
                  maxLength={300}
                  placeholder="House number, street, area, city"
                  className={cn(input, "resize-none py-3")}
                />
              </label>
            )}
            <label className="flex flex-col gap-2">
              <span className="text-[14px]">
                Anything we should know? <span className="text-muted">(optional)</span>
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="e.g. a gift message, or your skin type"
                className={cn(input, "resize-none py-3")}
              />
            </label>
          </div>
        ) : shown === "pay" ? (
          <PaymentPanel
            totalKobo={q.hasPrice ? q.totalKobo : null}
            isMinimum={q.isMinimum}
            delivery={fulfilment === "delivery"}
          />
        ) : (
          sent && <SentPanel href={orderWhatsappLink(sent, config)} />
        )}
      </div>

      <footer className="border-t border-line bg-surface/70 px-5 py-4 sm:px-8 sm:py-5">
        {empty ? (
          <Dialog.Close className={secondary + " w-full"}>CONTINUE SHOPPING</Dialog.Close>
        ) : shown === "cart" ? (
          <div className="flex flex-col gap-3">
            {q.hasPrice && (
              <p className="flex justify-between text-[15px]">
                <span>Total</span>
                <strong className="font-medium">
                  {from}
                  {formatNaira(q.totalKobo)}
                </strong>
              </p>
            )}
            <button type="button" onClick={() => setStep("details")} className={primary}>
              CHECKOUT <ArrowRight className="size-4" />
            </button>
          </div>
        ) : shown === "details" ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-[auto_1fr] gap-2">
              <button
                type="button"
                onClick={() => setStep("cart")}
                className={secondary}
                aria-label="Back to cart"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={continueToPay}
                disabled={missing.length > 0}
                className={cn(
                  primary,
                  "disabled:bg-ink/10 disabled:text-muted disabled:hover:bg-ink/10",
                )}
              >
                CONTINUE <ArrowRight className="size-4" />
              </button>
            </div>
            {missing.length > 0 && (
              <span className="text-center text-[12px] text-muted">Add {missing.join(", ")}</span>
            )}
          </div>
        ) : shown === "pay" ? (
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => setStep("details")}
              className={secondary}
              aria-label="Back to your details"
            >
              <ArrowLeft className="size-4" />
            </button>
            <a
              href={orderWhatsappLink(details, config)}
              target="_blank"
              rel="noopener"
              onClick={() => {
                setSent(details);
                setStep("sent");
              }}
              className={primary}
            >
              <WhatsAppIcon className="size-5" /> SEND ORDER
            </a>
          </div>
        ) : (
          <button
            type="button"
            onClick={finish}
            className="inline-flex h-14 w-full items-center justify-center bg-ink text-[12px] font-semibold tracking-[0.22em] text-bg transition-colors hover:bg-accent hover:text-on-accent"
          >
            DONE
          </button>
        )}
      </footer>
    </>
  );
}

function PaymentPanel({
  totalKobo,
  isMinimum,
  delivery,
}: {
  totalKobo: number | null;
  isMinimum: boolean;
  delivery: boolean;
}) {
  const { payment } = useCart().config;
  const steps = [
    delivery
      ? "Tap Send order. WhatsApp opens with your order filled in."
      : totalKobo !== null
        ? "Transfer the total to the account above."
        : "Tap Send order to ask for your total.",
    delivery
      ? "We reply with the delivery fee. Then transfer the total plus delivery to the account above."
      : "Tap Send order. WhatsApp opens with your order filled in.",
    "Send your payment screenshot in the same chat.",
  ];
  return (
    <div className="flex flex-col gap-6 px-5 py-7 sm:px-8">
      <div className="grain relative flex flex-col gap-5 overflow-hidden rounded-card bg-night p-6 text-cream sm:p-7">
        <div className="flex items-center gap-3">
          <Landmark className="size-5 text-citrus" aria-hidden />
          <span className="text-[12px] font-medium tracking-[0.25em] text-citrus">
            PAY BY TRANSFER
          </span>
        </div>
        {totalKobo !== null ? (
          <div className="flex flex-col gap-2">
            <p className="font-display text-[40px] leading-none">{formatNaira(totalKobo)}</p>
            {(isMinimum || delivery) && (
              <p className="text-[13px] leading-relaxed text-cream/70">
                {[
                  isMinimum && "Based on starting prices; we confirm the final amount.",
                  delivery && "Plus delivery, confirmed on WhatsApp.",
                ]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            )}
          </div>
        ) : (
          <p className="text-[15px] leading-relaxed text-cream/80">
            Some products are priced on enquiry, so we confirm your total on WhatsApp.
          </p>
        )}
        <dl className="flex flex-col divide-y divide-white/10 border-t border-white/15">
          <Detail term="Bank" value={payment.bankName} />
          <Detail term="Account number" value={payment.accountNumber} copy />
          <Detail term="Account name" value={payment.accountName} />
        </dl>
      </div>
      <ol className="flex flex-col gap-3 border border-accent/50 bg-surface p-5 text-[15px] leading-relaxed">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-semibold text-on-accent">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SentPanel({ href }: { href: string }) {
  return (
    <div className="flex flex-col items-start gap-6 px-5 py-9 sm:px-8">
      <span className="grid size-14 place-items-center rounded-full bg-accent text-on-accent">
        <Check className="size-6" />
      </span>
      <div className="flex flex-col gap-3">
        <p className="text-[17px] leading-relaxed">
          <strong className="font-medium">Don&apos;t forget your proof of payment.</strong> Send
          your transfer screenshot in the WhatsApp chat.
        </p>
        <p className="text-[15px] leading-relaxed text-muted">
          Your order is confirmed once we receive it and reply.
        </p>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.12em] text-accent-ink underline-offset-4 hover:underline"
      >
        <WhatsAppIcon className="size-4" /> WhatsApp didn&apos;t open? Try again
      </a>
    </div>
  );
}

function Detail({ term, value, copy }: { term: string; value: string; copy?: boolean }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the number is still visible to copy by hand */
    }
  };
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-[11px] tracking-[0.2em] text-cream/60 uppercase">{term}</dt>
      <dd className="flex min-w-0 items-center justify-end gap-2.5 text-right text-[14px] leading-snug font-medium tracking-[0.03em]">
        <span className={copy ? "text-[16px] tracking-[0.1em] tabular-nums" : undefined}>
          {value}
        </span>
        {copy && (
          <button
            type="button"
            onClick={onCopy}
            aria-label={copied ? "Copied" : `Copy ${term.toLowerCase()}`}
            className="grid size-8 shrink-0 place-items-center rounded-full border border-white/20 transition-colors hover:border-citrus hover:text-citrus"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </button>
        )}
      </dd>
    </div>
  );
}
