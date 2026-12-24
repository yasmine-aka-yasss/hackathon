import { getSupabaseAdmin, tryGetSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import { buildProjectBrief } from "@/lib/rules";
import type { AdminSettings, ProjectBrief, PublicSettings } from "@/lib/types";

const PUBLIC_COLUMNS =
  "event_name, club_name, topic_published, reveal_at, deadline_at, countdown_target_at, event_start_at, event_end_at, registration_open";

export async function getPublicSettings(): Promise<{
  settings: PublicSettings | null;
  error: string | null;
}> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return { settings: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  // Read from the sanitized view — no topic columns are even selected.
  const { data, error } = await admin.from("public_project_settings").select(PUBLIC_COLUMNS).eq("id", 1).maybeSingle();
  if (error) return { settings: null, error: error.message };
  return { settings: (data as PublicSettings | null) ?? null, error: null };
}

export async function getAdminSettings(): Promise<AdminSettings | null> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return null;
  const { data } = await admin.from("event_settings").select("*").eq("id", 1).maybeSingle();
  return (data as AdminSettings | null) ?? null;
}

/**
 * Server-only gate. Before reveal the returned object contains ONLY
 * `revealed`, `reveal_at` and `deadline_at` — topic fields never reach the RSC payload.
 */
export async function getProjectBrief(nowMs: number = Date.now()): Promise<{
  brief: ProjectBrief | null;
  error: string | null;
}> {
  const settings = await getAdminSettings();
  if (!settings) return { brief: null, error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  return { brief: buildProjectBrief(settings, nowMs), error: null };
}

export function getAdminClientOrThrow() {
  return getSupabaseAdmin();
}
