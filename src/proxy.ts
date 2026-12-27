import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { SupabaseClient } from "@supabase/supabase-js";

const ADMIN_PREFIX = "/admin";
const ADMIN_HOME = ADMIN_PREFIX;
const ADMIN_LOGIN = `${ADMIN_PREFIX}/login`;
const MEMBER_LOGIN = "/login";
const MEMBER_DASHBOARD = "/member/dashboard";
// Member-only routes that admins must not access. /register is the public
// sign-up form and stays open to unauthenticated visitors.
const MEMBER_ROUTES = ["/member/dashboard", "/ticket", "/project", "/submission", "/register/create/team"];
// Public pages accessible without authentication.
const PUBLIC_ROUTES = ["/", "/auth/confirm"];

/** Role of the authenticated user, fetched from profiles. */
async function getUserRole(supabase: SupabaseClient): Promise<"admin" | "leader" | "member" | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return (data as { role: string } | null)?.role as "admin" | "leader" | "member" | null;
}

function isMemberRoute(pathname: string): boolean {
  return MEMBER_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isPublicRoute(pathname: string): boolean {
  // Public virtual ticket links use /ticket/[token] and must not require login.
  if (/^\/ticket\/[a-f0-9]{64}\/?$/.test(pathname)) return true;
  return PUBLIC_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function redirectWithCookies(url: URL, response: NextResponse): NextResponse {
  const res = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) {
    res.cookies.set(cookie);
  }
  return res;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) {
    // Supabase not configured: only protect admin routes.
    if (pathname === ADMIN_LOGIN) return NextResponse.next();
    if (pathname.startsWith(ADMIN_PREFIX)) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = ADMIN_LOGIN;
      redirect.searchParams.set("error", "setup");
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const role = await getUserRole(supabase);
  const isAuthenticated = role !== null;
  const isAdmin = role === "admin";

  // ----- Admin routes -----
  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (pathname === ADMIN_LOGIN) {
      if (isAdmin) {
        const redirect = request.nextUrl.clone();
        redirect.pathname = ADMIN_HOME;
        redirect.search = "";
return redirectWithCookies(redirect, response);
      }
      // Non-admin accounts may see the dedicated rejection notice on this
      // auth screen, but never the admin console itself.
      return NextResponse.next();
    }
    // Every /admin/* route except the login screen requires the admin role.
    if (!isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = ADMIN_LOGIN;
      redirect.search = "";
      redirect.searchParams.set("error", isAuthenticated ? "member_not_admin" : "admin_login_required");
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  // ----- Member routes -----
  if (isMemberRoute(pathname) && !isPublicRoute(pathname)) {
    if (isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = ADMIN_HOME;
      redirect.search = "";
      return NextResponse.redirect(redirect);
    }
    if (!isAuthenticated) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = MEMBER_LOGIN;
      redirect.search = "";
      redirect.searchParams.set("next", pathname);
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  // ----- Member login page -----
  if (pathname === MEMBER_LOGIN) {
    if (isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = ADMIN_HOME;
      redirect.search = "";
      return NextResponse.redirect(redirect);
    }
    if (isAuthenticated) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = MEMBER_DASHBOARD;
      redirect.search = "";
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  // ----- Schedule / About: signed-in only -----
  if (pathname === "/schedule" || pathname === "/about" || pathname.startsWith("/schedule/") || pathname.startsWith("/about/")) {
    if (!isAuthenticated) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = MEMBER_LOGIN;
      redirect.search = "";
      redirect.searchParams.set("next", pathname);
      return redirectWithCookies(redirect, response);
    }
    return response;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
