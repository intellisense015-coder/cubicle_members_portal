import { createHash } from "node:crypto";

export function noStore(response: Response) {
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  return response;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) return origin === new URL(request.url).origin;
  const referer = request.headers.get("referer");
  if (referer) return new URL(referer).origin === new URL(request.url).origin;
  return true;
}

export function requestIp(request: Request) {
  if (process.env.TRUST_PROXY_HEADERS === "true") {
    return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export function rateLimitKey(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
