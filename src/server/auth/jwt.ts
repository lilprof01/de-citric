/**
 * Session token (jose HS256), shared by proxy.ts and the server code. No "server-only"
 * import so the proxy can use it; nothing here is client-reachable.
 */
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "decitric_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const ISSUER = "decitric";
const AUDIENCE = "decitric-admin";

export type SessionClaims = {
  /** User id. */
  sub: string;
  /** User.sessionVersion at sign-in: bumping it in the DB kills every older cookie. */
  sv: number;
};

let secret: Uint8Array | undefined;

/** Read lazily so a missing AUTH_SECRET only breaks /admin, never the public pages. */
function secretKey(): Uint8Array {
  if (secret) return secret;
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET is missing or shorter than 32 characters");
  }
  secret = new TextEncoder().encode(value);
  return secret;
}

export function signSession(claims: SessionClaims): Promise<string> {
  return new SignJWT({ sv: claims.sv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey());
}

/** Signature + expiry only. Whether the user is still active is checked against the DB. */
export async function verifySession(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || typeof payload.sv !== "number") return null;
    return { sub: payload.sub, sv: payload.sv };
  } catch {
    return null;
  }
}
