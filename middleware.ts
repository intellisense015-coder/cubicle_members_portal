import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { demoMode, supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/config";
import { verifyAdminPinSession } from "@/lib/auth/admin-pin-session";

function redirectToLogin(request: NextRequest, admin: boolean) {
  const url = request.nextUrl.clone();
  url.pathname = admin ? "/admin/login" : "/login";
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const adminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const publicAdminRoute = pathname === "/admin/login" || pathname === "/admin/invite";
  const reviewRequiredRoute = pathname === "/review-required";
  const sensitiveRoute = pathname === "/login" || pathname === "/forgot-password" || pathname === "/reset-password" || pathname === "/admin/login" || pathname === "/admin/pin" || pathname.startsWith("/api/auth/") || pathname === "/api/admin/pin";

  const next = () => {
    const response = NextResponse.next({ request });
    if (sensitiveRoute) response.headers.set("Cache-Control", "no-store, max-age=0");
    return response;
  };

  // These pages must be reachable before an admin session exists. Without
  // this exception, /admin/login redirects back to itself forever.
  if (publicAdminRoute) return next();

  if (demoMode) {
    const cookieName = adminRoute ? "cubicle-demo-admin-session" : "cubicle-demo-session";
    if (request.cookies.get(cookieName)?.value !== "1") return redirectToLogin(request, adminRoute);
    if (adminRoute && pathname !== "/admin/pin" && request.cookies.get("cubicle-admin-pin")?.value !== "1") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/pin";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (!adminRoute) {
      const accessStatus = request.cookies.get("cubicle-demo-member-access")?.value;
      if (accessStatus === "suspended" || accessStatus === "deactivated") {
        const url = request.nextUrl.clone();
        url.pathname = "/member-access-unavailable";
        url.search = "";
        return NextResponse.redirect(url);
      }
      if (!reviewRequiredRoute && (accessStatus === "review_required" || accessStatus === "review_pending")) {
        const url = request.nextUrl.clone();
        url.pathname = "/review-required";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
    return next();
  }

  // Production must fail closed if authentication has not been configured.
  if (!supabaseConfigured) {
    return NextResponse.json({ error: "Authentication service is not configured" }, { status: 503 });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirectToLogin(request, adminRoute);

  if (adminRoute) {
    const { data: adminRole, error: roleError } = await supabase.rpc("get_my_admin_role");
    if (roleError || !adminRole) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (pathname !== "/admin/pin" && !(await verifyAdminPinSession(request.cookies.get("cubicle-admin-pin")?.value, user.id))) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/pin";
      url.search = "";
      return NextResponse.redirect(url);
    }
  } else {
    const { data: accessRows, error: accessError } = await supabase.rpc("get_member_portal_access");
    if (accessError) {
      return NextResponse.json({ error: "Member access service is unavailable" }, { status: 503 });
    }

    const access = Array.isArray(accessRows) ? accessRows[0] : accessRows;
    if (!access || ["suspended", "deactivated"].includes(access.access_status)) {
      const url = request.nextUrl.clone();
      url.pathname = "/member-access-unavailable";
      url.search = "";
      return NextResponse.redirect(url);
    }

    if (reviewRequiredRoute && access.review_required !== true && access.access_status !== "review_required") {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url);
    }

    if (!reviewRequiredRoute && (access.review_required === true || access.access_status === "review_required")) {
      const url = request.nextUrl.clone();
      url.pathname = "/review-required";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  if (sensitiveRoute) response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/bookings/:path*",
    "/my-bookings/:path*",
    "/visitors/:path*",
    "/issues/:path*",
    "/invoices/:path*",
    "/announcements/:path*",
    "/profile/:path*",
    "/review-required",
    "/admin/pin",
    "/admin/:path*",
  ],
};
