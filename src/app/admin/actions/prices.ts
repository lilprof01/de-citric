"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/server/activity";
import {
  checkbox,
  fields,
  firstIssue,
  idSchema,
  nairaSchema,
  optionalText,
  reorder,
  SAVE_FAILED,
  text,
  type EditorState,
} from "@/server/admin/content";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { contentTags } from "@/server/content";
import { getDb } from "@/server/db";

const PATH = "/admin/prices";

const priceSchema = z
  .object({
    category: z.string().trim().min(1, "Pick a category.").max(64, "Pick a category."),
    name: text("Name", 60),
    note: optionalText(80),
    pricing: z.enum(["fixed", "from", "range"], "Pick how the price shows."),
    price: nairaSchema("Price"),
    priceMax: z.string(),
    showPrice: z.boolean(),
    visible: z.boolean(),
    bookable: z.boolean(),
  })
  .transform(({ priceMax, price, category, ...rest }, ctx) => {
    let priceMaxKobo: number | null = null;
    if (rest.pricing === "range") {
      const max = nairaSchema("Highest price").safeParse(priceMax);
      if (!max.success) {
        ctx.addIssue({ code: "custom", message: "A range needs a highest price." });
        return z.NEVER;
      }
      if (max.data <= price) {
        ctx.addIssue({ code: "custom", message: "The highest price must be more than the lowest." });
        return z.NEVER;
      }
      priceMaxKobo = max.data;
    }
    if (rest.showPrice && price === 0) {
      ctx.addIssue({ code: "custom", message: "Enter a price, or untick “Show price”." });
      return z.NEVER;
    }
    return { ...rest, categoryId: category, priceKobo: price, priceMaxKobo };
  });

const FIELDS = ["category", "name", "note", "pricing", "price", "priceMax"] as const;

function parse(formData: FormData) {
  return priceSchema.safeParse({
    ...fields(formData, FIELDS),
    showPrice: checkbox(formData, "showPrice"),
    visible: checkbox(formData, "visible"),
    bookable: checkbox(formData, "bookable"),
  });
}

const NO_CATEGORY = "That category no longer exists. Reload the page and pick another.";

async function categoryExists(id: string) {
  return Boolean(await getDb().category.findUnique({ where: { id }, select: { id: true } }));
}

function saved() {
  updateTag(contentTags.prices);
  refresh();
}

export async function createPriceItem(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = parse(formData);
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  try {
    const db = getDb();
    if (!(await categoryExists(parsed.data.categoryId))) return { error: NO_CATEGORY };
    const last = await db.priceItem.aggregate({ _max: { sortOrder: true } });
    const item = await db.priceItem.create({
      data: { ...parsed.data, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
    await logActivity({
      userId: me.id,
      action: "price.create",
      entity: "PriceItem",
      entityId: item.id,
      details: { name: item.name },
    });
  } catch (error) {
    console.error("[prices] create failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return { success: parsed.data.visible ? "Added. It's on the site now." : "Added, hidden from the site." };
}

export async function updatePriceItem(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(formData.get("id"));
  const parsed = parse(formData);
  if (!id.success) return { error: "That product no longer exists." };
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  try {
    const db = getDb();
    const before = await db.priceItem.findUnique({ where: { id: id.data } });
    if (!before) return { error: "That product no longer exists." };
    if (!(await categoryExists(parsed.data.categoryId))) return { error: NO_CATEGORY };
    await db.priceItem.update({ where: { id: id.data }, data: parsed.data });
    await logActivity({
      userId: me.id,
      action: "price.update",
      entity: "PriceItem",
      entityId: id.data,
      details: {
        name: parsed.data.name,
        from: { priceKobo: before.priceKobo, priceMaxKobo: before.priceMaxKobo, visible: before.visible },
        to: { priceKobo: parsed.data.priceKobo, priceMaxKobo: parsed.data.priceMaxKobo, visible: parsed.data.visible },
      },
    });
  } catch (error) {
    console.error("[prices] update failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return { success: "Saved." };
}

export async function deletePriceItem(priceItemId: string): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(priceItemId);
  if (!id.success) return { error: "That product no longer exists." };

  try {
    // Past orders keep their own copy of the item (BookingItem), so nothing else changes.
    const item = await getDb().priceItem.delete({ where: { id: id.data } });
    await logActivity({
      userId: me.id,
      action: "price.delete",
      entity: "PriceItem",
      entityId: id.data,
      details: { name: item.name, categoryId: item.categoryId, priceKobo: item.priceKobo },
    });
  } catch (error) {
    console.error("[prices] delete failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {};
}

export async function movePriceItem(priceItemId: string, direction: "up" | "down"): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(priceItemId);
  if (!id.success || (direction !== "up" && direction !== "down")) return { error: "That move isn't valid." };

  try {
    const db = getDb();
    const rows = await db.priceItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, sortOrder: true, categoryId: true },
    });
    const changes = reorder(rows, id.data, direction, (a, b) => a.categoryId === b.categoryId);
    if (changes.length === 0) return {};
    await db.$transaction(
      changes.map((c) => db.priceItem.update({ where: { id: c.id }, data: { sortOrder: c.sortOrder } })),
    );
    await logActivity({ userId: me.id, action: "price.move", entity: "PriceItem", entityId: id.data, details: { direction } });
  } catch (error) {
    console.error("[prices] move failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {};
}
