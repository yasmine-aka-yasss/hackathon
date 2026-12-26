import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const { url: SUPABASE_URL, anonKey } = getSupabaseConfig();

async function buildServerClient() {
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          try {
            cookieStore.set(name, value, options);
          } catch {
            // Route handlers can set cookies; ignore if already committed.
          }
        }
      },
    },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  if (!token_hash || type !== "signup") {
    return NextResponse.redirect(new URL("/login?error=confirm_invalid", request.url));
  }

  const supabase = await buildServerClient();

  // Complete the email confirmation. This sets the session cookie on success.
  const { error } = await supabase.auth.verifyOtp({ token_hash, type });
  if (error) {
    // Log server-side only, never tokens.
    console.error("Email confirmation failed:", error.message);
    const isExpired = /expired|invalid/i.test(error.message);
    return NextResponse.redirect(
      new URL(`/login?error=${isExpired ? "confirm_expired" : "confirm_failed"}`, request.url),
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?error=confirm_failed", request.url));
  }

  // Look up the profile (role + team) to decide the destination.
  const admin = getSupabaseAdmin();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, team_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "leader") {
    return NextResponse.redirect(
      new URL(profile.team_id ? "/register" : "/register/create/team", request.url),
    );
  }
  // Member (or any other role) goes to the member dashboard if they have a team.
  return NextResponse.redirect(new URL(profile?.team_id ? "/member/dashboard" : "/register", request.url));
}
