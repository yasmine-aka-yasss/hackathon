import { getSupabaseServer } from "@/lib/supabase/server";
import { generateQrDataUrl } from "@/lib/qr";

export type ParticipantQrReason = "no_team" | "disqualified" | "no_credential" | "error";

export interface ParticipantQr {
  fullName: string;
  teamName: string;
  teamCode: string;
  teamStatus: string;
  qrDataUrl: string;
  updatedAt: string;
}

export interface ParticipantQrResult {
  ok: boolean;
  qr?: ParticipantQr;
  reason?: ParticipantQrReason;
  message: string;
}

interface ParticipantQrRow {
  out_profile_id?: string;
  profile_id?: string;
  out_full_name?: string;
  full_name?: string;
  out_team_id?: string;
  team_id?: string;
  out_team_name?: string;
  team_name?: string;
  out_team_code?: string;
  team_code?: string;
  out_team_status?: string;
  team_status?: string;
  out_credential_id?: string;
  credential_id?: string;
  out_token?: string;
  token?: string;
  out_updated_at?: string;
  updated_at?: string;
}

function pickString(
  row: ParticipantQrRow | null | undefined,
  outKey: string,
  legacyKey: string,
): string | undefined {
  if (!row) return undefined;
  const out = (row as Record<string, unknown>)[outKey];
  const legacy = (row as Record<string, unknown>)[legacyKey];
  return typeof out === "string" ? out : typeof legacy === "string" ? legacy : undefined;
}

function describeRpcError(error: { message?: string }): ParticipantQrResult {
  const message = error.message ?? "Unable to load your participant QR.";
  if (/No team membership/i.test(message)) {
    return {
      ok: false,
      reason: "no_team",
      message: "You are not a member of a team yet. Create or join a team to get your personal QR.",
    };
  }
  if (/Team is disqualified/i.test(message)) {
    return {
      ok: false,
      reason: "disqualified",
      message: "Your team has been disqualified, so personal QR credentials are unavailable.",
    };
  }
  if (/No active participant QR|Contact an administrator/i.test(message)) {
    return {
      ok: false,
      reason: "no_credential",
      message: "Your participant QR has been revoked. Ask an administrator to regenerate it.",
    };
  }
  return { ok: false, reason: "error", message };
}

export async function fetchMyParticipantQr(refresh = false): Promise<ParticipantQrResult> {
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, reason: "error", message: "Supabase is not configured." };

  const rpc = refresh ? "regenerate_my_participant_qr" : "get_my_participant_qr";
  const { data, error } = await supabase.rpc(rpc);
  if (error) return describeRpcError(error as { message?: string });

  const row = (Array.isArray(data) ? data[0] : data) as ParticipantQrRow | null;
  if (!row) return { ok: false, reason: "no_credential", message: "No active participant QR is available." };

  const token = pickString(row, "out_token", "token");
  if (!token) return { ok: false, reason: "no_credential", message: "No active participant QR is available." };

  const qrDataUrl = await generateQrDataUrl(token);

  return {
    ok: true,
    qr: {
      fullName: pickString(row, "out_full_name", "full_name") ?? "",
      teamName: pickString(row, "out_team_name", "team_name") ?? "",
      teamCode: pickString(row, "out_team_code", "team_code") ?? "",
      teamStatus: pickString(row, "out_team_status", "team_status") ?? "",
      qrDataUrl,
      updatedAt: pickString(row, "out_updated_at", "updated_at") ?? new Date().toISOString(),
    },
    message: "Your participant QR is ready.",
  };
}