"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getAuthContext, type ActionResult } from "@/lib/data/auth";
import { fetchMyParticipantQr } from "@/lib/data/participant-qr";
import { friendlyError } from "@/lib/errors";
import { QR_TOKEN_SCHEMA } from "@/lib/rules";

export interface RegeneratedParticipantQr {
  qrDataUrl: string;
  updatedAt: string;
}

export async function regenerateMyParticipantQrAction(): Promise<ActionResult<RegeneratedParticipantQr>> {
  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, error: "Please sign in to continue." };
  if (ctx.profile.role === "admin") {
    return { ok: false, error: "Admins cannot regenerate a participant QR from the participant area." };
  }

  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const result = await fetchMyParticipantQr(true);
  if (!result.ok || !result.qr) return { ok: false, error: result.message };

  revalidatePath("/member/qr");
  revalidatePath("/register");

  return {
    ok: true,
    data: { qrDataUrl: result.qr.qrDataUrl, updatedAt: result.qr.updatedAt },
    message: "Your participant QR has been regenerated. The previous code no longer works.",
  };
}

export interface ResolvedParticipantQr {
  profileId: string;
  fullName: string;
  isLeader: boolean;
  teamId: string;
  teamName: string;
  teamCode: string;
  teamStatus: string;
  credentialId: string;
}

interface ResolvedParticipantQrRow {
  profile_id: string;
  full_name: string;
  is_leader: boolean;
  team_id: string;
  team_name: string;
  team_code: string;
  team_status: string;
  credential_id: string;
}

export async function resolveParticipantQrAction(token: string): Promise<ActionResult<ResolvedParticipantQr>> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") return { ok: false, error: "Admin access required." };
  if (!QR_TOKEN_SCHEMA.safeParse(token).success) return { ok: false, error: "Invalid QR token." };

  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase.rpc("resolve_participant_qr", { p_token: token });
  if (error) return { ok: false, error: friendlyError(error).message };

  const row = (Array.isArray(data) ? data[0] : data) as ResolvedParticipantQrRow | null;
  if (!row) return { ok: false, error: "Invalid or revoked participant QR token." };

  return {
    ok: true,
    data: {
      profileId: row.profile_id,
      fullName: row.full_name,
      isLeader: row.is_leader,
      teamId: row.team_id,
      teamName: row.team_name,
      teamCode: row.team_code,
      teamStatus: row.team_status,
      credentialId: row.credential_id,
    },
  };
}