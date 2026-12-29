"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/data/auth";
import { friendlyError } from "@/lib/errors";
import { extractQrToken } from "@/lib/qr";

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

export interface ParticipantHistoryRow {
  schedule_item_id: string;
  event_title: string;
  category: string;
  starts_at: string;
  attended: boolean;
  recorded_by: string | null;
  recorded_by_name: string | null;
  recorded_at: string | null;
}

type AdminClient = NonNullable<Awaited<ReturnType<typeof getSupabaseServer>>>;

async function requireAdmin(): Promise<{ supabase: AdminClient } | { error: string }> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") return { error: "Admin access required." };
  const supabase = await getSupabaseServer();
  if (!supabase) return { error: "Supabase is not configured." };
  return { supabase };
}

const uuidSchema = z.string().uuid();

export async function scanAttendanceAction(token: string): Promise<{
  ok: boolean;
  message?: string;
  data?: AttendanceScanRow[];
}> {
  const admin = await requireAdmin();
  if ("error" in admin) return { ok: false, message: admin.error };

  const resolvedToken = extractQrToken(token);
  if (!resolvedToken) return { ok: false, message: "Invalid QR token." };

  const { data, error } = await admin.supabase.rpc("scan_attendance", { p_token: resolvedToken });
  if (error) return { ok: false, message: friendlyError(error).message };
  return { ok: true, data: (data as AttendanceScanRow[] | null) ?? [] };
}

export async function recordAttendanceAction(
  token: string,
  scheduleItemId: string,
): Promise<{ ok: boolean; message?: string }> {
  const admin = await requireAdmin();
  if ("error" in admin) return { ok: false, message: admin.error };

  const resolvedToken = extractQrToken(token);
  if (!resolvedToken) return { ok: false, message: "Invalid QR token." };

  const parsed = z.object({ scheduleItemId: uuidSchema }).safeParse({ scheduleItemId });
  if (!parsed.success) return { ok: false, message: "Invalid schedule event." };

  const { data, error } = await admin.supabase.rpc("record_attendance_token", {
    p_token: resolvedToken,
    p_schedule_item_id: parsed.data.scheduleItemId,
  });
  if (error) return { ok: false, message: friendlyError(error).message };
  if (data === false) return { ok: true, message: "Attendance already recorded." };
  if (data !== true) return { ok: false, message: "Attendance was not recorded." };

  revalidatePath("/admin/qr");
  return { ok: true, message: "Attendance recorded." };
}

export async function markAttendanceAction(
  _prev: unknown,
  data: { profileId: string; scheduleItemId: string },
): Promise<{ ok: boolean; message?: string }> {
  const admin = await requireAdmin();
  if ("error" in admin) return { ok: false, message: admin.error };

  const parsed = z
    .object({ profileId: uuidSchema, scheduleItemId: uuidSchema })
    .safeParse(data);
  if (!parsed.success) return { ok: false, message: "Invalid attendance request." };

  const { data: inserted, error } = await admin.supabase.rpc("mark_attendance", {
    p_profile_id: parsed.data.profileId,
    p_schedule_item_id: parsed.data.scheduleItemId,
  });
  if (error) return { ok: false, message: friendlyError(error).message };
  if (inserted === false) return { ok: true, message: "Attendance already recorded." };
  if (inserted !== true) return { ok: false, message: "Attendance was not recorded." };

  revalidatePath("/admin/attendance");
  return { ok: true, message: "Attendance recorded." };
}

export async function removeAttendanceAction(
  _prev: unknown,
  data: { profileId: string; scheduleItemId: string; note?: string },
): Promise<{ ok: boolean; message?: string }> {
  const admin = await requireAdmin();
  if ("error" in admin) return { ok: false, message: admin.error };

  const parsed = z
    .object({
      profileId: uuidSchema,
      scheduleItemId: uuidSchema,
      note: z.string().trim().max(500).nullish(),
    })
    .safeParse(data);
  if (!parsed.success) return { ok: false, message: "Invalid attendance correction." };

  const { data: removed, error } = await admin.supabase.rpc("remove_attendance", {
    p_profile_id: parsed.data.profileId,
    p_schedule_item_id: parsed.data.scheduleItemId,
    p_note: parsed.data.note ?? null,
  });
  if (error) return { ok: false, message: friendlyError(error).message };
  if (removed === false) return { ok: true, message: "Attendance was not recorded." };
  if (removed !== true) return { ok: false, message: "Attendance was not removed." };

  revalidatePath("/admin/attendance");
  return { ok: true, message: "Attendance removed." };
}

export async function getParticipantHistoryAction(
  profileId: string,
): Promise<{ ok: boolean; data?: ParticipantHistoryRow[]; message?: string }> {
  const admin = await requireAdmin();
  if ("error" in admin) return { ok: false, message: admin.error };

  const parsed = uuidSchema.safeParse(profileId);
  if (!parsed.success) return { ok: false, message: "Invalid participant." };

  const { data, error } = await admin.supabase.rpc("participant_attendance_history", {
    p_profile_id: parsed.data,
  });
  if (error) return { ok: false, message: friendlyError(error).message };
  return { ok: true, data: (data ?? []) as ParticipantHistoryRow[] };
}