import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Invitation, Profile, Team, TeamMember } from "@/lib/types";

export interface TeamContext {
  team: Team | null;
  members: TeamMember[];
  invitations: Invitation[];
}

export async function getTeamContext(profile: Profile): Promise<TeamContext> {
  const admin = getSupabaseAdmin();
  if (!profile.team_id) return { team: null, members: [], invitations: [] };

  const [{ data: team }, { data: memberRows }, { data: invitationRows }] = await Promise.all([
    admin.from("teams").select("*").eq("id", profile.team_id).maybeSingle(),
    admin
      .from("team_members")
      .select("joined_at, profiles!inner(id, full_name, email, role)")
      .eq("team_id", profile.team_id)
      .order("joined_at", { ascending: true }),
    admin
      .from("invitations")
      .select("*")
      .eq("team_id", profile.team_id)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ]);

  const members: TeamMember[] = (memberRows ?? []).map((row) => {
    const p = row.profiles as unknown as Profile;
    return {
      id: p.id,
      full_name: p.full_name,
      email: p.email,
      role: p.role,
      is_leader: p.id === (team as Team | null)?.leader_id,
      joined_at: row.joined_at as string,
    };
  });

  return {
    team: (team as Team | null) ?? null,
    members,
    invitations: (invitationRows as Invitation[] | null) ?? [],
  };
}

export async function getTeamById(teamId: string): Promise<Team | null> {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from("teams").select("*").eq("id", teamId).maybeSingle();
  return (data as Team | null) ?? null;
}

export async function getMembersForTeam(teamId: string): Promise<TeamMember[]> {
  const admin = getSupabaseAdmin();
  const [{ data: team }, { data: rows }] = await Promise.all([
    admin.from("teams").select("leader_id").eq("id", teamId).maybeSingle(),
    admin
      .from("team_members")
      .select("joined_at, profiles!inner(id, full_name, email, role)")
      .eq("team_id", teamId)
      .order("joined_at", { ascending: true }),
  ]);
  const leaderId = (team as { leader_id: string } | null)?.leader_id;
  return (rows ?? []).map((row) => {
    const p = row.profiles as unknown as Profile;
    return {
      id: p.id,
      full_name: p.full_name,
      email: p.email,
      role: p.role,
      is_leader: p.id === leaderId,
      joined_at: row.joined_at as string,
    };
  });
}

export interface AdminTeamRow {
  team: Team;
  members: TeamMember[];
  leaderName: string;
  leaderEmail: string;
  hasSubmission: boolean;
}

export async function getAllTeams(): Promise<AdminTeamRow[]> {
  const admin = getSupabaseAdmin();
  const [{ data: teams }, { data: memberRows }, { data: submissions }] = await Promise.all([
    admin.from("teams").select("*").order("created_at", { ascending: false }),
    admin.from("team_members").select("team_id, joined_at, profiles!inner(id, full_name, email, role)"),
    admin.from("submissions").select("team_id"),
  ]);

  const submitted = new Set((submissions ?? []).map((s) => s.team_id as string));
  const byTeam = new Map<string, TeamMember[]>();
  for (const row of memberRows ?? []) {
    const p = row.profiles as unknown as Profile;
    const teamId = row.team_id as string;
    const list = byTeam.get(teamId) ?? [];
    list.push({
      id: p.id,
      full_name: p.full_name,
      email: p.email,
      role: p.role,
      is_leader: false,
      joined_at: row.joined_at as string,
    });
    byTeam.set(teamId, list);
  }

  return ((teams ?? []) as Team[]).map((team) => {
    const members = (byTeam.get(team.id) ?? []).map((m) => ({ ...m, is_leader: m.id === team.leader_id }));
    const leader = members.find((m) => m.is_leader);
    return {
      team,
      members,
      leaderName: leader?.full_name ?? "Unknown",
      leaderEmail: leader?.email ?? "",
      hasSubmission: submitted.has(team.id),
    };
  });
}
