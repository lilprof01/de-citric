"use client";

import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from "lucide-react";
import { startTransition, useActionState, useState, useTransition } from "react";
import type { EditorState } from "@/server/admin/content";
import { cn } from "@/lib/utils";
import { buttonClass } from "./styles";
import { FormMessage } from "./ui";

type FormAction = (prev: EditorState, formData: FormData) => Promise<EditorState>;
type WrappedState = EditorState & { resetKey?: number };

/**
 * A form wired to an editor Server Action. Submits through onSubmit so a failed save
 * keeps what she typed (React clears a plain `<form action>` after every run).
 * `resetOnSuccess` empties the form after a successful add.
 */
export function EditorForm({
  action,
  submitLabel,
  pendingLabel = "SAVING…",
  resetOnSuccess = false,
  className,
  children,
}: {
  action: FormAction;
  submitLabel: string;
  pendingLabel?: string;
  resetOnSuccess?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState<WrappedState, FormData>(async (prev, formData) => {
    const result = await action(prev, formData);
    const resetKey = (prev.resetKey ?? 0) + (resetOnSuccess && result.success ? 1 : 0);
    return { ...result, resetKey };
  }, {});

  return (
    <form
      key={state.resetKey ?? 0}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => run(formData));
      }}
      className={cn("flex flex-col gap-5", className)}
    >
      {children}
      {/* Messages sit next to the button so they show where she just tapped. */}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={buttonClass.primary}>
          {pending ? pendingLabel : submitLabel}
        </button>
        {!pending && <FormMessage error={state.error} success={state.success} />}
      </div>
    </form>
  );
}

export function Checkbox({
  name,
  label,
  defaultChecked,
  hint,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex items-start gap-3 text-[15px]">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-1 size-4 shrink-0 accent-accent"
      />
      <span className="flex flex-col">
        {label}
        {hint && <span className="text-[13px] text-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** Move up / down and (optionally) delete for one row. Each tap saves straight away. */
export function RowTools({
  name,
  isFirst,
  isLast,
  onMove,
  onDelete,
}: {
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: "up" | "down") => Promise<EditorState>;
  onDelete?: () => Promise<EditorState>;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (fn: () => Promise<EditorState>) => {
    setError(undefined);
    start(async () => {
      const res = await fn();
      if (res.error) setError(res.error);
    });
  };
  const iconButton = cn(buttonClass.quiet, "h-10 px-3");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending || isFirst}
        onClick={() => run(() => onMove("up"))}
        className={iconButton}
        aria-label={`Move ${name} up`}
      >
        <ArrowUp className="size-4" />
      </button>
      <button
        type="button"
        disabled={pending || isLast}
        onClick={() => run(() => onMove("down"))}
        className={iconButton}
        aria-label={`Move ${name} down`}
      >
        <ArrowDown className="size-4" />
      </button>
      {onDelete && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Delete “${name}”? This can't be undone. Untick “Show on the site” to hide it instead.`)) {
              run(onDelete);
            }
          }}
          className={cn(buttonClass.danger, "h-10 px-3")}
          aria-label={`Delete ${name}`}
        >
          <Trash2 className="size-4" />
        </button>
      )}
      <FormMessage error={error} />
    </div>
  );
}

/** A collapsed row: summary line with an Edit/Close button, opens into its edit form. */
export function EditorRow({
  title,
  meta,
  hidden,
  tools,
  children,
}: {
  title: string;
  meta: string;
  hidden?: boolean;
  tools: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-4 px-3 py-3 transition-colors hover:bg-surface group-open:bg-surface [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className={cn("text-[16px] group-open:text-accent-ink", hidden && "text-muted")}>
              {title}
              {hidden && <span className="ml-2 text-[13px] tracking-[0.12em] text-muted">HIDDEN</span>}
            </span>
            <span className="text-[14px] text-muted">{meta}</span>
          </span>
          {/* Looks like a button; the whole summary line is the click target. */}
          <span className="flex h-10 w-[92px] shrink-0 items-center justify-center gap-1.5 border border-line bg-bg text-[14px] transition-colors group-open:border-accent group-open:text-accent-ink">
            <span className="group-open:hidden">Edit</span>
            <span className="hidden group-open:inline">Close</span>
            <ChevronDown className="size-4 transition-transform duration-300 group-open:rotate-180" aria-hidden />
          </span>
        </summary>
        <div className="mt-5 mb-6 ml-3 flex flex-col gap-5 border-l-2 border-accent/40 pl-4">
          {children}
          {tools}
        </div>
      </details>
    </li>
  );
}
