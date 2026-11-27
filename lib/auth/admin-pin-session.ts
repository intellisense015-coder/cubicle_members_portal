const encoder = new TextEncoder();

function toBase64Url(value: Uint8Array | string) {
  const bytes = typeof value === "string" ? encoder.encode(value) : value;
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function getKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createAdminPinSession(userId: string, maxAgeSeconds: number) {
  const secret = process.env.ADMIN_PANEL_COOKIE_SECRET;
  if (!secret || secret.length < 32) return null;
  const now = Math.floor(Date.now() / 1000);
  const payload = toBase64Url(JSON.stringify({ sub: userId, iat: now, exp: now + maxAgeSeconds }));
  const signature = await crypto.subtle.sign("HMAC", await getKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifyAdminPinSession(token: string | undefined, userId: string) {
  const secret = process.env.ADMIN_PANEL_COOKIE_SECRET;
  if (!secret || secret.length < 32 || !token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  try {
    const validSignature = await crypto.subtle.verify("HMAC", await getKey(secret), fromBase64Url(signature), encoder.encode(payload));
    if (!validSignature) return false;
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as { sub?: string; exp?: number };
    return parsed.sub === userId && typeof parsed.exp === "number" && parsed.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
