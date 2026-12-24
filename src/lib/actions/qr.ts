"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getAuthContext, type ActionResult } from "@/lib/data/auth";
import { friendlyError } from "@/lib/errors";
import { extractQrToken } from "@/lib/qr";
import type { TicketVerificationResult } from "@/lib/types";

export async function verifyTicketAction(
  input: string,
): Promise<ActionResult<TicketVerificationResult>> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return { ok: false, error: "Admin access required." };
  }

  const token = extractQrToken(input);
  if (!token) return { ok: false, error: "Invalid QR token or ticket link." };

  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase.rpc("verify_ticket_token", { p_token: token });
  if (error) return { ok: false, error: friendlyError(error).message };

  revalidatePath("/admin/qr");
  return { ok: true, data: data as TicketVerificationResult };
}

export async function regenerateQrTokenAction(teamId: string): Promise<ActionResult<string>> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return { ok: false, error: "Admin access required." };
  }
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase.rpc("regenerate_qr_token", { p_team_id: teamId });
  if (error) return { ok: false, error: friendlyError(error).message };

  revalidatePath("/admin/teams");
  revalidatePath("/admin/qr");
  return { ok: true, data: data as string };
}
