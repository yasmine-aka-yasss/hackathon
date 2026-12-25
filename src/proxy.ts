import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { SupabaseClient } from "@supabase/supabase-js";

const ADMIN_PREFIX = "/admin";
const ADMIN_LOGIN = `${ADMIN_PREFIX}/login`;
const MEMBER_LOGIN = "/login";
// /register sub-pages (choice, create, join) handle their own auth and must be
// accessible to unsigned users. Member dashboard and ticket/project/submission are protected.
const MEMBER_PROTECTED = ["/member/dashboard", "/ticket", "/project", "/submission"];

/** Role of the authenticated user, fetched from profiles. */
async function getUserRole(supabase: SupabaseClient): Promise<"admin" | "leader" | "member" | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return (data as { role: string } | null)?.role as "admin" | "leader" | "member" | null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public virtual ticket links use /ticket/[token] and must not require login.
  const isPublicTicket = /^\/ticket\/[a-f0-9]{64}\/?$/.test(pathname);

  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) {
    // Supabase not configured: only protect admin routes.
    if (pathname.startsWith(ADMIN_PREFIX) && pathname !== ADMIN_LOGIN) {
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
        redirect.pathname = `${ADMIN_PREFIX}/dashboard`;
        return NextResponse.redirect(redirect);
      }
      if (isAuthenticated) {
        const redirect = request.nextUrl.clone();
        redirect.pathname = MEMBER_LOGIN;
        redirect.searchParams.set("error", "admin_only");
        return NextResponse.redirect(redirect);
      }
      return NextResponse.next();
    }
    if (!isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = isAuthenticated ? MEMBER_LOGIN : ADMIN_LOGIN;
      redirect.searchParams.set(
        "error",
        isAuthenticated ? "member_not_admin" : "admin_login_required",
      );
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  // ----- Member login page -----
  if (pathname === MEMBER_LOGIN) {
    if (isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = `${ADMIN_PREFIX}/`;
      return NextResponse.redirect(redirect);
    }
    if (isAuthenticated) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = "/member/dashboard";
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  // ----- Member-protected routes -----
  const isMemberProtected = MEMBER_PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (isMemberProtected && !isPublicTicket) {
    if (!isAuthenticated) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = MEMBER_LOGIN;
      redirect.searchParams.set("next", pathname);
      return NextResponse.redirect(redirect);
    }
    if (isAdmin) {
      const redirect = request.nextUrl.clone();
      redirect.pathname = `${ADMIN_PREFIX}/`;
      return NextResponse.redirect(redirect);
    }
    return NextResponse.next();
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
