import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/server/env";

const CONNECTION_FAILURE =
  /DatabaseNotReachable|timeout exceeded when trying to connect|Connection terminated|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|Can't reach database server|P1001|P1017|server closed the connection unexpectedly/i;

const RETRIES = 2;

function describe(value: unknown, depth = 0): string {
  if (depth > 3 || value === null || typeof value !== "object") return typeof value === "string" ? value : "";
  const record = value as Record<string, unknown>;
  const own = [record.name, record.message, record.code, record.kind].filter((part) => typeof part === "string").join(" ");
  const meta = record.meta as Record<string, unknown> | undefined;
  return [own, describe(record.cause, depth + 1), describe(meta?.driverAdapterError, depth + 1), describe(record.originalError, depth + 1)].join(" ");
}

export function isConnectionFailure(error: unknown): boolean {
  return CONNECTION_FAILURE.test(describe(error));
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createClient() {
  const adapter = new PrismaPg(
    {
      connectionString: getEnv().DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 10_000,
      // Neon cold starts take a few seconds. Kept well under Next's 50s "use cache" fill limit.
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    },
    { onPoolError: (error) => console.warn("[db] idle connection dropped:", error.message) },
  );
  return new PrismaClient({ adapter, transactionOptions: { maxWait: 10_000, timeout: 15_000 } }).$extends({
    query: {
      async $allOperations({ args, query, operation, model }) {
        for (let attempt = 0; ; attempt += 1) {
          try {
            return await query(args);
          } catch (error) {
            if (attempt >= RETRIES || !isConnectionFailure(error)) throw error;
            console.warn(`[db] connection failure on ${model ?? ""}.${operation}, retrying (${attempt + 1}/${RETRIES})`);
            await wait(400 * (attempt + 1));
          }
        }
      },
    },
  });
}

export type Db = ReturnType<typeof createClient>;

const globalForPrisma = globalThis as typeof globalThis & { prismaClient?: Db };

export function getDb(): Db {
  if (!globalForPrisma.prismaClient) {
    globalForPrisma.prismaClient = createClient();
  }
  return globalForPrisma.prismaClient;
}
