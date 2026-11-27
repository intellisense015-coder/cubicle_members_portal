import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { demoMode, supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { noStore, sameOrigin } from "@/lib/server/request-security";

const genericError = "The invitation could not be prepared. Please try again.";

function reply(body: Record<string, unknown>, status = 200) {
  const response = NextResponse.json(body, { status });
  noStore(response);
  return response;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: genericError }, 403);
  if (demoMode) return reply({ error: "Use the development invitation flow." }, 400);
  if (!supabaseConfigured || !supabaseUrl || !supabaseAnonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) return reply({ error: "Invitation service is temporarily unavailable." }, 503);
  const body = await request.json().catch(() => null) as { name?: string; email?: string } | null;
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (name.length < 1 || name.length > 80 || !/^\S+@\S+\.\S+$/.test(email) || email.length > 320) return reply({ error: "Enter a valid name and email address." }, 400);
  const caller = await createClient();
  const { data: { user }, error: userError } = await caller.auth.getUser();
  if (userError || !user) return reply({ error: "Authentication is required." }, 401);
  const { data: callerRole, error: roleError } = await caller.rpc("get_my_admin_role");
  const { data: canManage, error: permissionError } = await caller.rpc("is_permission_granted", { p_permission_key: "admin_users.manage" });
  if (roleError || permissionError || !callerRole || canManage !== true) return reply({ error: "You are not allowed to invite administrators." }, 403);
  const limit = await checkRateLimit(request, "admin-invite", user.id, 5, 60 * 60);
  if (!limit.allowed) {
    const response = reply({ error: "Too many invitations. Please try again later." }, 429);
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const adminClient = createSupabaseClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: role, error: roleLookupError } = await adminClient.from("admin_roles").select("role_key").eq("role_key", "editor").eq("active", true).maybeSingle();
  if (roleLookupError || !role) return reply({ error: "No active administrator role is configured." }, 503);
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (process.env.NODE_ENV === "production" && !configuredOrigin) return reply({ error: "Invitation service is temporarily unavailable." }, 503);
  const origin = configuredOrigin ? new URL(configuredOrigin).origin : new URL(request.url).origin;
  const { data: invitation, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, { data: { full_name: name }, redirectTo: `${origin}/admin/invite` });
  if (inviteError || !invitation.user) return reply({ error: genericError }, 502);
  const { error: adminLinkError } = await adminClient.from("admin_users").insert({ user_id: invitation.user.id, role: "editor", active: true });
  if (adminLinkError) {
    await adminClient.auth.admin.deleteUser(invitation.user.id);
    return reply({ error: genericError }, 502);
  }
  await adminClient.from("os_auth_state").upsert({ user_id: invitation.user.id, role: "editor", is_onboarded: false, invitation_status: "pending", invited_by: user.id, invited_at: new Date().toISOString() }, { onConflict: "user_id" });
  await adminClient.from("os_security_audit_log").insert({ action: "admin.invite", outcome: "success", actor_user_id: user.id, target_user_id: invitation.user.id, entity_type: "admin_user", entity_id: invitation.user.id, metadata: { role: "editor" } });
  return reply({ ok: true, email }, 201);
}
