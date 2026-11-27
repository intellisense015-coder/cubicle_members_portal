import { NextResponse } from "next/server";
import { demoMode, supabaseConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { noStore, sameOrigin } from "@/lib/server/request-security";

const genericMessage = "If an account matches that email, reset instructions will be sent shortly.";

function reply() {
  const response = NextResponse.json({ ok: true, message: genericMessage });
  noStore(response);
  return response;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    const response = NextResponse.json({ error: "Request rejected." }, { status: 403 });
    noStore(response);
    return response;
  }
  const body = await request.json().catch(() => null) as { email?: string } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  const limit = await checkRateLimit(request, "password-reset", email || "invalid", 5, 15 * 60);
  if (!limit.allowed) {
    const response = NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    noStore(response);
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || demoMode || !supabaseConfigured) return reply();
  if (process.env.NODE_ENV === "production" && !process.env.SUPABASE_SERVICE_ROLE_KEY) return reply();
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (process.env.NODE_ENV === "production" && !configuredOrigin) return reply();
  try {
    const origin = configuredOrigin ? new URL(configuredOrigin).origin : new URL(request.url).origin;
    await (await createClient()).auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
  } catch {
    // Keep the response indistinguishable whether the account exists or not.
  }
  return reply();
}
