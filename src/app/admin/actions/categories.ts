"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/server/activity";
import { checkbox, fields, firstIssue, idSchema, reorder, SAVE_FAILED, text, type EditorState } from "@/server/admin/content";
import { MANAGERS, requireRole } from "@/server/auth/session";
import { contentTags } from "@/server/content";
import { CATEGORY_PREFIX } from "@/server/content/images";
import { getDb } from "@/server/db";

const PATH = "/admin/categories";

const categorySchema = z.object({
  name: text("Name", 60),
  tagline: text("Tagline", 80),
  description: text("Description", 400),
  showPrice: z.boolean(),
  visible: z.boolean(),
});

const FIELDS = ["name", "tagline", "description"] as const;

function parse(formData: FormData) {
  return categorySchema.safeParse({
    ...fields(formData, FIELDS),
    showPrice: checkbox(formData, "showPrice"),
    visible: checkbox(formData, "visible"),
  });
}

function saved() {
  updateTag(contentTags.categories);
  refresh();
}

/** "Body care & oils" → "body-care-oils". Fixed once created: the photo slot uses it. */
function slugify(name: string) {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "category"
  );
}

export async function createCategory(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const parsed = parse(formData);
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  try {
    const db = getDb();
    const base = slugify(parsed.data.name);
    const taken = new Set(
      (await db.category.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map(
        (c) => c.slug,
      ),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

    const last = await db.category.aggregate({ _max: { sortOrder: true } });
    const category = await db.category.create({
      data: { ...parsed.data, slug, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
    await logActivity({
      userId: me.id,
      action: "category.create",
      entity: "Category",
      entityId: category.id,
      details: { name: category.name, slug },
    });
  } catch (error) {
    console.error("[categories] create failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {
    success: parsed.data.visible
      ? "Added. Add its products on the Products page."
      : "Added, hidden from the site.",
  };
}

export async function updateCategory(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(formData.get("id"));
  const parsed = parse(formData);
  if (!id.success) return { error: "That category no longer exists." };
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  try {
    const db = getDb();
    const before = await db.category.findUnique({ where: { id: id.data }, select: { id: true } });
    if (!before) return { error: "That category no longer exists." };
    await db.category.update({ where: { id: id.data }, data: parsed.data });
    await logActivity({
      userId: me.id,
      action: "category.update",
      entity: "Category",
      entityId: id.data,
      details: { name: parsed.data.name, visible: parsed.data.visible },
    });
  } catch (error) {
    console.error("[categories] update failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return { success: "Saved." };
}

/** Only an empty category can go: products must be moved or deleted first. */
export async function deleteCategory(categoryId: string): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(categoryId);
  if (!id.success) return { error: "That category no longer exists." };

  try {
    const db = getDb();
    const products = await db.priceItem.count({ where: { categoryId: id.data } });
    if (products > 0) {
      return {
        error: `It still has ${products} product${products === 1 ? "" : "s"}. Move or delete them on the Products page first, or untick “Show on the site” to hide it.`,
      };
    }
    // Past orders keep the category name in their own copy (BookingItem), so nothing else changes.
    const category = await db.category.delete({ where: { id: id.data } });
    await db.imageSlot.deleteMany({ where: { key: `${CATEGORY_PREFIX}${category.slug}` } });
    await logActivity({
      userId: me.id,
      action: "category.delete",
      entity: "Category",
      entityId: id.data,
      details: { name: category.name, slug: category.slug },
    });
  } catch (error) {
    console.error("[categories] delete failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  updateTag(contentTags.images);
  return {};
}

export async function moveCategory(categoryId: string, direction: "up" | "down"): Promise<EditorState> {
  const me = await requireRole(MANAGERS, PATH);
  const id = idSchema.safeParse(categoryId);
  if (!id.success || (direction !== "up" && direction !== "down")) return { error: "That move isn't valid." };

  try {
    const db = getDb();
    const rows = await db.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, sortOrder: true },
    });
    const changes = reorder(rows, id.data, direction);
    if (changes.length === 0) return {};
    await db.$transaction(
      changes.map((c) => db.category.update({ where: { id: c.id }, data: { sortOrder: c.sortOrder } })),
    );
    await logActivity({ userId: me.id, action: "category.move", entity: "Category", entityId: id.data, details: { direction } });
  } catch (error) {
    console.error("[categories] move failed", error);
    return { error: SAVE_FAILED };
  }
  saved();
  return {};
}
