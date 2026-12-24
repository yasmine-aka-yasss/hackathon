import { getSupabaseServer } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import type { Profile, Role } from "@/lib/types";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile;
}

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

export async function getCurrentUser(): Promise<{ id: string; email: string } | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from("profiles").select("*").eq("id", userId).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await getProfile(user.id);
  if (!profile) return null;
  return { userId: user.id, email: user.email, profile };
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong. Please try again.";
}

export async function requireConfigured(): Promise<string | null> {
  const supabase = await getSupabaseServer();
  return supabase ? null : SUPABASE_NOT_CONFIGURED_MESSAGE;
}

/** Guard server actions by role. */
export async function requireRole(roles: Role[]): Promise<AuthContext | ActionResult<never>> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, error: "Please sign in to continue." };
  if (!roles.includes(ctx.profile.role)) {
    return { ok: false, error: "You do not have permission to perform this action." };
  }
  return ctx;
}
