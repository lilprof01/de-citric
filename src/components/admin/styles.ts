import { cn } from "@/lib/utils";

/** Plain class strings, importable from server and client components alike. */

/** Same field look as the booking dialog: square, hairline border, accent on focus. */
export const inputClass =
  "h-12 w-full border border-line bg-bg px-4 text-[16px] outline-none transition-colors focus:border-accent disabled:opacity-60";

export const labelClass = "text-[12px] font-semibold tracking-[0.22em] text-muted";

const buttonBase =
  "inline-flex h-12 items-center justify-center gap-2 px-6 text-[12px] font-semibold tracking-[0.22em] transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-60";

export const buttonClass = {
  primary: cn(buttonBase, "bg-accent text-on-accent hover:bg-ink hover:text-bg"),
  quiet: cn(buttonBase, "border border-line hover:border-accent hover:text-accent-ink"),
  danger: cn(buttonBase, "border border-line text-red-700 hover:border-red-700 dark:text-red-400"),
};
