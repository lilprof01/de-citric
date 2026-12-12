import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/server/db";

/** Audit trail. Never let a logging failure break the action that triggered it. */
export async function logActivity(entry: {
  userId: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  details?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await getDb().activityLog.create({ data: entry });
  } catch (error) {
    console.error("[activity] failed to log", entry.action, error);
  }
}
