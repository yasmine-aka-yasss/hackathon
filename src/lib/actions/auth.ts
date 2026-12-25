"use server";

import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { EMAIL_SCHEMA, FULL_NAME_SCHEMA, PASSWORD_SCHEMA } from "@/lib/rules";
import { getProfile } from "@/lib/data/auth";
import type { ActionState } from "./types";
import { friendlyActionState } from "./types";

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (formData.get("adminOnly")) {
    return {
      ok: false,
      error: "Use the administrator sign-in page.",
      hint: "Open /admin/login to sign in with an administrator account.",
    };
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      hint: "Use the exact email you registered with or were invited with.",
    };
  }
  if (!password) {
    return { ok: false, error: "Enter your password.", hint: "Passwords are at least 8 characters." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error) return friendlyActionState(error);

  const profile = await getProfile(data.user.id);
  if (profile?.role === "admin") {
    redirect("/admin");
  }

  const rawNext = formData.get("next");
  if (
    typeof rawNext === "string" &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.startsWith("/admin")
  ) {
    redirect(rawNext);
  }
  redirect("/member/dashboard");
}

/** Dedicated admin authentication: verifies the DB role before accepting the session. */
export async function adminLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  if (!email.success) {
    return { ok: false, error: "Enter a valid email address.", hint: "Use your administrator email address." };
  }
  if (!password) {
    return { ok: false, error: "Enter your password." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: email.data, password });
  if (error) {
    return friendlyActionState(error);
  }

  // Role lives in profiles (DB), never in client metadata. Verify with the
  // service-role client before trusting the newly created session.
  const profile = await getProfile(data.user.id);
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "This account does not have administrator privileges.",
      hint: "Participants should use the member sign-in page at /login.",
    };
  }

  redirect("/admin");
}

export async function signupLeaderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  const fullName = FULL_NAME_SCHEMA.safeParse(formData.get("fullName"));
  const password = PASSWORD_SCHEMA.safeParse(formData.get("password"));

  if (!email.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      hint: "Your teammates will be invited using the exact email they sign in with.",
    };
  }
  if (!fullName.success) {
    return { ok: false, error: "Enter your full name (2–100 characters)." };
  }
  if (!password.success) {
    return {
      ok: false,
      error: password.error.issues[0]?.message ?? "Invalid password.",
      hint: "Use at least 8 characters so your account stays secure.",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.data,
    password: password.data,
    options: { data: { full_name: fullName.data } },
  });
  if (error) return friendlyActionState(error);

  if (!data.session || !data.user) {
    return {
      ok: true,
      message: "Account created. Check your inbox to confirm your email address, then sign in to create your team.",
      hint: "Don't see it? Check your spam folder. Email confirmation is required before your first sign-in.",
    };
  }

  // If the email had a pending member invitation, the DB trigger already linked them.
  const profile = await getProfile(data.user.id);
  const rawNext = formData.get("next");
  const next =
    typeof rawNext === "string" && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/register";
  if (profile?.team_id) {
    redirect(next);
  }
  redirect(next);
}

export async function logoutAction(): Promise<void> {
  const supabase = await getSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

export async function adminLogoutAction(): Promise<void> {
  const supabase = await getSupabaseServer();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}

/** Only for bootstrapping the first admin via scripts/create-admin.ts (service role). */
export async function isEmailAlreadyRegistered(email: string): Promise<boolean> {
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email.toLowerCase().trim())
    .maybeSingle();
  return Boolean(data);
}

export interface InvitationCheck {
  invited: boolean;
  teamId: string | null;
  teamName: string | null;
  teamCode: string | null;
  leaderEmail: string | null;
  error?: string;
}

type InvitationResult =
  | { ok: true; data: InvitationCheck }
  | { ok: false; error: string; hint?: string };

/** Check whether an email has a pending team invitation (for the "join existing team" flow). */
export async function checkInvitationAction(
  email: string,
): Promise<InvitationResult> {
  const normalized = email.toLowerCase().trim();
  if (!EMAIL_SCHEMA.safeParse(normalized).success) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const admin = getSupabaseAdmin();
  const { data: invitation, error } = await admin
    .from("invitations")
    .select("id, team_id, email, status, expires_at, teams(name, team_code, leader_id)")
    .eq("email", normalized)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Could not verify your invitation. Please try again." };
  }

  if (!invitation) {
    return {
      ok: false,
      error: "This email has not been invited to any team.",
      hint: "Ask your team leader to register your email address before you sign up.",
    };
  }

  const team = (invitation as unknown as { teams: { name: string | null; team_code: string | null } | null })
    .teams;
  return {
    ok: true,
    data: {
      invited: true,
      teamId: invitation.team_id as string,
      teamName: team?.name ?? null,
      teamCode: team?.team_code ?? null,
      leaderEmail: invitation.email as string,
    },
  };
}
