"use server";

import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { EMAIL_SCHEMA, PASSWORD_SCHEMA, USERNAME_SCHEMA } from "@/lib/rules";
import { getProfile } from "@/lib/data/auth";
import type { ActionState } from "./types";
import { friendlyActionState } from "./types";

const SITE_URL = getSupabaseConfig().url?.replace(/\/$/, "") ?? "";

interface PendingInvitationRow {
  id: string;
  team_id: string;
  email: string;
  status: string;
  expires_at: string;
  teams: { name: string | null; team_code: string | null } | null;
}

/** Pending, unexpired invitation row for an email, or null. Server-only check. */
async function getPendingInvitation(
  admin: ReturnType<typeof getSupabaseAdmin>,
  email: string,
): Promise<PendingInvitationRow | null> {
  const { data, error } = await admin
    .from("invitations")
    .select("id, team_id, email, status, expires_at, teams(name, team_code, leader_id)")
    .eq("email", email)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) return null;
  return (data as PendingInvitationRow | null) ?? null;
}

function isValidNext(rawNext: unknown): boolean {
  return (
    typeof rawNext === "string" &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.startsWith("/admin")
  );
}

/** Returns true if the normalized email is on the admin email blacklist. */
async function isEmailBlacklisted(admin: ReturnType<typeof getSupabaseAdmin>, email: string): Promise<boolean> {
  const { data } = await admin
    .from("email_blacklist")
    .select("id")
    .eq("email", email.toLowerCase().trim())
    .maybeSingle();
  return Boolean(data);
}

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

  // Block sign-in if the email is blacklisted.
  const admin = getSupabaseAdmin();
  if (await isEmailBlacklisted(admin, email.data)) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "This email address has been blocked from signing in.",
      hint: "Contact the CyberTrace organizers if you believe this is a mistake.",
    };
  }

  const rawNext = formData.get("next");
  let next: string;
  if (isValidNext(rawNext)) {
    next = rawNext as string;
  } else if (!profile) {
    next = "/register";
  } else if (profile.role === "leader") {
    next = profile.team_id ? "/register" : "/register/create/team";
  } else {
    next = profile.team_id ? "/member/dashboard" : "/register";
  }
  redirect(next);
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

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  const username = USERNAME_SCHEMA.safeParse(formData.get("username"));
  const password = PASSWORD_SCHEMA.safeParse(formData.get("password"));
  const role = String(formData.get("role") ?? "");

  if (!email.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      hint: "Your teammates will be invited using the exact email they sign in with.",
    };
  }
  if (!username.success) {
    return {
      ok: false,
      error: username.error.issues[0]?.message ?? "Invalid username.",
      hint: "3–30 characters: letters, numbers and underscores only.",
    };
  }
  if (!password.success) {
    return {
      ok: false,
      error: password.error.issues[0]?.message ?? "Invalid password.",
      hint: "Use at least 8 characters so your account stays secure.",
    };
  }
  if (role !== "leader" && role !== "member") {
    return { ok: false, error: "Choose Team leader or Team member." };
  }

  const normalized = email.data.toLowerCase().trim();
  const usernameValue = username.data.toLowerCase().trim();
  const admin = getSupabaseAdmin();

  // Each email belongs to at most one account.
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", normalized)
    .maybeSingle();
  if (existingProfile) {
    return {
      ok: false,
      error: "This email is already associated with an account.",
      hint: "Sign in at /login instead. If you forgot your password, ask an organizer to reset it.",
    };
  }

  // Username must be unique, ignoring case.
  const { data: existingUsername } = await admin
    .from("profiles")
    .select("id")
    .eq("username", usernameValue)
    .maybeSingle();
  if (existingUsername) {
    return {
      ok: false,
      error: "This username is already taken.",
      hint: "Choose another username.",
    };
  }

  // Pending, unexpired invitation for this email (if any).
  const invitation = await getPendingInvitation(admin, normalized);

  if (role === "leader") {
    // A leader-to-be with a pending invitation must sign up as a member
    // instead, otherwise the signup trigger silently makes them a member.
    if (invitation) {
      return {
        ok: false,
        error: "This email was invited to join a team.",
        hint: "Choose 'Team member' to sign up with your invitation, or ask your team leader to revoke the invitation if you want to lead your own team.",
      };
    }
  } else {
    // Members may only sign up with an invited, unexpired email.
    if (!invitation) {
      return {
        ok: false,
        error: "Ask your team leader to invite this email first.",
        hint: "Your leader declares your email when creating the team; then you can sign up and join the team automatically.",
      };
    }
  }

  // Block signup if the email is blacklisted.
  if (await isEmailBlacklisted(admin, normalized)) {
    return {
      ok: false,
      error: "This email address has been blocked from registering.",
      hint: "Contact the CyberTrace organizers if you believe this is a mistake.",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalized,
    password: password.data,
    options: {
      data: { username: usernameValue, full_name: usernameValue, role },
      emailRedirectTo: SITE_URL ? `${SITE_URL}/auth/confirm` : undefined,
    },
  });
  if (error) return friendlyActionState(error);

  if (!data.session || !data.user) {
    return {
      ok: true,
      message: "Account created. Check your inbox to confirm your email address, then sign in.",
      hint: "Don't see it? Check your spam folder. Email confirmation is required before your first sign-in.",
    };
  }

  // Email confirmation is off: the session exists and the trigger linked the profile.
  const profile = await getProfile(data.user.id);
  const rawNext = formData.get("next");
  let next: string;
  if (isValidNext(rawNext)) {
    next = rawNext as string;
  } else if (profile?.team_id) {
    next = profile.role === "leader" ? "/register" : "/member/dashboard";
  } else {
    next = "/register/create/team";
  }
  redirect(next);
}

export async function resendVerificationAction(formData: FormData): Promise<ActionState> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: SUPABASE_NOT_CONFIGURED_MESSAGE };

  const email = EMAIL_SCHEMA.safeParse(formData.get("email"));
  if (!email.success) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const { error } = await supabase.auth.resend({
    email: email.data,
    type: "signup",
    options: { emailRedirectTo: SITE_URL ? `${SITE_URL}/auth/confirm` : undefined },
  });
  if (error) {
    // Log server-side only, never passwords or tokens.
    console.error("Verification resend failed:", error.message);
    return friendlyActionState(error);
  }

  return {
    ok: true,
    message: "Verification email resent. Check your inbox.",
    hint: "If it doesn't arrive, check your spam folder or try again in a few minutes.",
  };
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
  const invitation = await getPendingInvitation(admin, normalized);

  if (!invitation) {
    return {
      ok: false,
      error: "This email has not been invited to any team.",
      hint: "Ask your team leader to register your email address before you sign up.",
    };
  }

  const team = invitation.teams;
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
