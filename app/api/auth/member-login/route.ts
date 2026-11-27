import { NextResponse } from "next/server";
import { demoMode, supabaseConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { noStore, sameOrigin } from "@/lib/server/request-security";

const genericError = "We couldn't sign you in. Please check your details and try again.";

function reply(body: Record<string, unknown>, status = 200, retryAfter?: number) {
  const response = NextResponse.json(body, { status });
  noStore(response);
  if (retryAfter) response.headers.set("Retry-After", String(retryAfter));
  return response;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: genericError }, 403);
  const body = await request.json().catch(() => null) as { email?: string; password?: string } | null;
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || password.length > 1024) return reply({ error: genericError }, 401);
  if (process.env.NODE_ENV === "production" && !process.env.SUPABASE_SERVICE_ROLE_KEY) return reply({ error: "Authentication is temporarily unavailable." }, 503);
  const ipLimit = await checkRateLimit(request, "member-login-ip", "all", 30, 15 * 60);
  const accountLimit = await checkRateLimit(request, "member-login-account", email, 10, 15 * 60);
  if (!ipLimit.allowed || !accountLimit.allowed) return reply({ error: "Too many attempts. Please try again later." }, 429, Math.max(ipLimit.retryAfterSeconds, accountLimit.retryAfterSeconds));
  if (!supabaseConfigured && !demoMode) return reply({ error: "Authentication is temporarily unavailable." }, 503);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return reply({ error: genericError }, 401);
    const { data: accessRows, error: accessError } = await supabase.rpc("get_member_portal_access");
    const access = Array.isArray(accessRows) ? accessRows[0] : accessRows;
    if (accessError || !access || ["suspended", "deactivated"].includes(access.access_status)) {
      await supabase.auth.signOut();
      return reply({ error: genericError }, 401);
    }
    return reply({ ok: true });
  } catch {
    return reply({ error: "Authentication is temporarily unavailable." }, 503);
  }
}
