import { tryGetSupabaseAdmin } from "@/lib/supabase/admin";
import { generateQrDataUrl, getTicketUrl } from "@/lib/qr";
import type { Profile, Team, TeamMember, TeamTicket, TicketVerificationResult } from "@/lib/types";

export async function buildTeamTicket(team: Team, members: TeamMember[]): Promise<TeamTicket> {
  const ticket_url = getTicketUrl(team.qr_token);
  const qr_data_url = await generateQrDataUrl(ticket_url);
  return { team, members, registration_status: team.status, qr_data_url, ticket_url };
}

export async function getTicketByToken(token: string): Promise<TeamTicket | null> {
  const admin = tryGetSupabaseAdmin();
  if (!admin) return null;
  const { data: team } = await admin.from("teams").select("*").eq("qr_token", token).maybeSingle();
  if (!team) return null;

  const { data: rows } = await admin
    .from("team_members")
    .select("joined_at, profiles!inner(id, full_name, email, role)")
    .eq("team_id", (team as Team).id)
    .order("joined_at", { ascending: true });

  const t = team as Team;
  const members: TeamMember[] = (rows ?? []).map((row) => {
    const p = row.profiles as unknown as Profile;
    return {
      id: p.id,
      full_name: p.full_name,
      email: p.email,
      role: p.role,
      is_leader: p.id === t.leader_id,
      joined_at: row.joined_at as string,
    };
  });

  return buildTeamTicket(t, members);
}

/** Admin-only verification via SECURITY DEFINER RPC (logs the scan). */
export async function verifyTicketToken(token: string): Promise<
  { ok: true; result: TicketVerificationResult } | { ok: false; error: string }
> {
  const { getSupabaseServer } = await import("@/lib/supabase/server");
  const supabase = await getSupabaseServer();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase.rpc("verify_ticket_token", { p_token: token });
  if (error) return { ok: false, error: error.message };
  return { ok: true, result: data as TicketVerificationResult };
}
