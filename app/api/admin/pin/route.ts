import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { demoMode, supabaseConfigured } from "@/lib/config";
import { createAdminPinSession } from "@/lib/auth/admin-pin-session";
import { verifyAdminPin } from "@/lib/server/admin-pin";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { noStore, sameOrigin } from "@/lib/server/request-security";
import { createClient } from "@/lib/supabase/server";

const PIN_COOKIE = "cubicle-admin-pin";
const genericError = "PIN verification failed. Please try again.";

function reply(body: Record<string, unknown>, status = 200, retryAfter?: number) {
  const response = NextResponse.json(body, { status });
  noStore(response);
  if (retryAfter) response.headers.set("Retry-After", String(retryAfter));
  return response;
}

function weakPin(pin: string) {
  return new Set(["000000", "111111", "123456", "654321", "246810"]).has(pin) || /^([0-9])\1{5}$/.test(pin);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { pin?: string; remember?: boolean } | null;
  const pin = String(body?.pin ?? "").trim();
  if (!sameOrigin(request)) return reply({ error: genericError }, 403);
  if (!/^\d{6}$/.test(pin) || (!demoMode && weakPin(pin))) return reply({ error: genericError }, 401);

  const cookieStore = await cookies();
  if (demoMode) {
    if (cookieStore.get("cubicle-demo-admin-session")?.value !== "1") return reply({ error: genericError }, 401);
    if (pin !== (process.env.ADMIN_PANEL_PIN ?? "246810")) return reply({ error: genericError }, 401);
    const response = reply({ ok: true });
    response.cookies.set(PIN_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: body?.remember === false ? 60 * 60 * 8 : 60 * 60 * 24 * 30 });
    return response;
  } else {
    if (!supabaseConfigured || !process.env.ADMIN_PANEL_PIN_HASH || !process.env.ADMIN_PANEL_COOKIE_SECRET) return reply({ error: "Admin verification is temporarily unavailable." }, 503);
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return reply({ error: genericError }, 401);
    const { data: role, error: roleError } = await supabase.rpc("get_my_admin_role");
    if (roleError || !role) return reply({ error: genericError }, 401);
    const ipLimit = await checkRateLimit(request, "admin-pin-ip", "all", 12, 10 * 60);
    const userLimit = await checkRateLimit(request, "admin-pin-user", user.id, 6, 10 * 60);
    if (!ipLimit.allowed || !userLimit.allowed) return reply({ error: "Too many attempts. Please try again later." }, 429, Math.max(ipLimit.retryAfterSeconds, userLimit.retryAfterSeconds));
    if (!(await verifyAdminPin(pin, process.env.ADMIN_PANEL_PIN_HASH))) return reply({ error: genericError }, 401);
    const maxAge = body?.remember === false ? 60 * 60 * 8 : 60 * 60 * 24 * 30;
    const session = await createAdminPinSession(user.id, maxAge);
    if (!session) return reply({ error: "Admin verification is temporarily unavailable." }, 503);
    const response = reply({ ok: true });
    response.cookies.set(PIN_COOKIE, session, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge });
    return response;
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return reply({ error: genericError }, 403);
  const response = reply({ ok: true });
  response.cookies.set(PIN_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}
