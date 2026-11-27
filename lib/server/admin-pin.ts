import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
import type { ScryptOptions } from "node:crypto";

function scrypt(password: string, salt: Buffer, keyLength: number, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) => {
    nodeScrypt(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

/** Verify an encoded scrypt PIN hash. Raw PINs are never persisted or compared from the client. */
export async function verifyAdminPin(pin: string, encodedHash: string | undefined) {
  if (!encodedHash) return false;
  const parts = encodedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, nText, rText, pText, saltText, digestText] = parts;
  const N = Number(nText);
  const r = Number(rText);
  const p = Number(pText);
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || N < 16384 || N > 1048576 || r < 8 || r > 32 || p < 1 || p > 8) return false;
  try {
    const salt = Buffer.from(saltText, "base64url");
    const expected = Buffer.from(digestText, "base64url");
    const actual = await scrypt(pin, salt, expected.length, { N, r, p });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function makeAdminPinHash(pin: string) {
  const salt = randomBytes(16);
  return scrypt(pin, salt, 64, { N: 16384, r: 8, p: 1 }).then((digest) => `scrypt$16384$8$1$${salt.toString("base64url")}$${digest.toString("base64url")}`);
}
