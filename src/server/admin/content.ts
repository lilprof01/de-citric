import "server-only";
import { z } from "zod";

/** Shared bits for the content editors (services, prices, training, settings). */

export type EditorState = { error?: string; success?: string };

export const SAVE_FAILED = "Couldn't save. Check your connection and try again.";

export const idSchema = z.string().min(1).max(64);

/** A checkbox is "on" when ticked and missing when not. */
export const checkbox = (formData: FormData, name: string) => formData.get(name) === "on";

/** Naira typed in a form ("14,000", "₦14000") → kobo. */
export const nairaSchema = (label: string) =>
  z
    .string()
    .transform((v) => v.replace(/[₦,\s]/g, ""))
    .pipe(
      z
        .string()
        .regex(/^\d{1,9}$/, `${label}: enter a whole naira amount, e.g. 14000.`)
        .transform((v) => Number(v) * 100),
    );

export const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} can't be empty.`).max(max, `${label}: at most ${max} characters.`);

/** Empty input → null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

/** One item per line, blank lines dropped. */
export const lines = (label: string, maxItems: number, maxLen: number) =>
  z
    .string()
    .transform((v) =>
      v
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().max(maxLen, `${label}: each line at most ${maxLen} characters.`))
        .min(1, `${label}: add at least one line.`)
        .max(maxItems, `${label}: at most ${maxItems} lines.`),
    );

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

/** Reads the named fields as strings ("" when missing) for zod. */
export function fields<K extends string>(formData: FormData, names: readonly K[]): Record<K, string> {
  return Object.fromEntries(
    names.map((n) => {
      const v = formData.get(n);
      return [n, typeof v === "string" ? v : ""];
    }),
  ) as Record<K, string>;
}

/**
 * New sortOrder values after moving `id` one place up or down among the rows that share
 * its group (e.g. a price category). Rows come in display order; every row is renumbered
 * 1..n so old ties can't block a move. Returns only the rows whose value changed.
 */
export function reorder<T extends { id: string; sortOrder: number }>(
  rows: T[],
  id: string,
  direction: "up" | "down",
  sameGroup: (a: T, b: T) => boolean = () => true,
): { id: string; sortOrder: number }[] {
  const list = [...rows];
  const from = list.findIndex((r) => r.id === id);
  if (from === -1) return [];
  const step = direction === "up" ? -1 : 1;
  let to = from + step;
  while (to >= 0 && to < list.length && !sameGroup(list[from], list[to])) to += step;
  if (to < 0 || to >= list.length) return [];
  [list[from], list[to]] = [list[to], list[from]];
  return list
    .map((r, i) => ({ id: r.id, sortOrder: i + 1, before: r.sortOrder }))
    .filter((r) => r.sortOrder !== r.before)
    .map(({ id: rowId, sortOrder }) => ({ id: rowId, sortOrder }));
}
