import { tryGetSupabaseAdmin } from "@/lib/supabase/admin";
import { SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/supabase/config";
import type { Announcement, ScheduleItem } from "@/lib/types";

export async function getAnnouncements(): Promise<{
  items: Announcement[];
  error: string | null;
}> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return { items: [], error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  const { data, error } = await admin
    .from("announcements")
    .select("*")
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) return { items: [], error: error.message };
  return { items: (data ?? []) as Announcement[], error: null };
}

export async function getSchedule(): Promise<{
  items: ScheduleItem[];
  error: string | null;
}> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return { items: [], error: SUPABASE_NOT_CONFIGURED_MESSAGE };
  const { data, error } = await admin
    .from("schedule_items")
    .select("*")
    .order("starts_at", { ascending: true });
  if (error) return { items: [], error: error.message };
  return { items: (data ?? []) as ScheduleItem[], error: null };
}
