import "server-only";
import { hash, verify } from "@node-rs/argon2";

// OWASP argon2id minimum (19 MiB, 2 passes), same as Movers.
const ARGON2_OPTIONS = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password, ARGON2_OPTIONS);
  } catch {
    return false;
  }
}

/** A valid hash to verify against when the email is unknown, so timing does not leak which emails exist. */
let dummyHash: Promise<string> | undefined;
export function burnPasswordCheck(password: string): Promise<boolean> {
  dummyHash ??= hashPassword("decitric-timing-equaliser");
  return dummyHash.then((h) => verifyPassword(h, password));
}
