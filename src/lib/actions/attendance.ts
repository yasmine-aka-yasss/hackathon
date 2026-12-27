"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/data/auth";

export interface AttendanceScanRow {
  profileId: string;
  fullName: string;
  teamName: string;
  scheduleItemId: string;
  eventTitle: string;
  category: string;
  startsAt: string;
  attended: boolean;
}

export async function scanAttendanceAction(token: string): Promise<{
  ok: boolean;
  message?: string;
  data?: AttendanceScanRow[];
}> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, message: "Unauthorized." };
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("scan_attendance", { p_token: token });
  if (error) return { ok: false, message: error.message };
  return { ok: true, data: (data as AttendanceScanRow[] | null) ?? [] };
}

export async function recordAttendanceAction(token: string, scheduleItemId: string): Promise<{ ok: boolean; message?: string }> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, message: "Unauthorized." };
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("record_attendance_token", {
    p_token: token,
    p_schedule_item_id: scheduleItemId,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/qr");
  return { ok: true, message: "Attendance recorded." };
}

export async function markAttendanceAction(
  _prev: unknown,
  data: { profileId: string; scheduleItemId: string },
): Promise<{ ok: boolean; message?: string }> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, message: "Unauthorized." };
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("mark_attendance", {
    p_profile_id: data.profileId,
    p_schedule_item_id: data.scheduleItemId,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/attendance");
  return { ok: true, message: "Attendance recorded." };
}

export async function removeAttendanceAction(
  _prev: unknown,
  data: { profileId: string; scheduleItemId: string; note?: string },
): Promise<{ ok: boolean; message?: string }> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, message: "Unauthorized." };
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.rpc("remove_attendance", {
    p_profile_id: data.profileId,
    p_schedule_item_id: data.scheduleItemId,
    p_note: data.note ?? null,
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/attendance");
  return { ok: true, message: "Attendance removed." };
}
