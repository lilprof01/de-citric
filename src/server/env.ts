import "server-only";
import { z } from "zod";

// AUTH_SECRET is read on its own in server/auth/jwt.ts.
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url(),
  // Optional so a missing key only disables uploads in the back office (see server/media).
  CLOUDINARY_CLOUD_NAME: z.string().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().min(1).optional(),
  // Optional: without both, emails are only logged (see server/mail). EMAIL_FROM like
  // "De-citric Skincare <orders@decitric.com.ng>", on a domain verified in Resend.
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Throws when a variable is missing; public content readers catch it and use site.ts. */
export function getEnv(): Env {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`Invalid server environment: ${missing}`);
  }

  cached = parsed.data;
  return cached;
}
