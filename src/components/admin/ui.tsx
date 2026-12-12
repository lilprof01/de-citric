"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { buttonClass, inputClass } from "./styles";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-[14px]">{label}</span>
      {children}
      {hint && <span className="text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

/** Submit button that disables itself while its form's action runs. */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  className,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: keyof typeof buttonClass;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn(buttonClass[variant], className)}>
      {pending ? (pendingLabel ?? "PLEASE WAIT…") : children}
    </button>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (error) {
    return (
      <p role="alert" className="text-[14px] text-red-700 dark:text-red-400">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="text-[14px] text-accent-ink">
        {success}
      </p>
    );
  }
  return null;
}

/** A one-time link the admin sends on WhatsApp until emails arrive (step 8). */
export function CopyLink({ link, label, note }: { link: string; label: string; note?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2 border border-accent/40 bg-surface p-4">
      <p className="text-[14px]">{label}. Send it to them on WhatsApp:</p>
      <div className="flex gap-2">
        <input readOnly value={link} onFocus={(e) => e.target.select()} className={inputClass} />
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className={cn(buttonClass.quiet, "shrink-0 px-4")}
          aria-label="Copy link"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      {note && <p className="text-[13px] text-muted">{note}</p>}
    </div>
  );
}

