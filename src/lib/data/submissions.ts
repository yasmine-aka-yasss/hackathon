import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { EVENT } from "@/lib/config";
import type { Submission } from "@/lib/types";

export async function getSubmissionByTeam(teamId: string): Promise<Submission | null> {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from("submissions").select("*").eq("team_id", teamId).maybeSingle();
  return (data as Submission | null) ?? null;
}

export interface AdminSubmissionRow {
  submission: Submission;
  teamName: string;
  teamCode: string;
  leaderName: string;
  leaderEmail: string;
}

export async function getAllSubmissions(): Promise<AdminSubmissionRow[]> {
  const admin = getSupabaseAdmin();
  const [{ data: submissions }, { data: teams }] = await Promise.all([
    admin.from("submissions").select("*").order("updated_at", { ascending: false }),
    admin.from("teams").select("id, name, team_code, leader_id"),
  ]);
  const teamMap = new Map(
    ((teams ?? []) as Array<{ id: string; name: string; team_code: string; leader_id: string }>).map((t) => [t.id, t]),
  );
  const [{ data: profiles }] = await Promise.all([
    admin.from("profiles").select("id, full_name, email"),
  ]);
  const profileMap = new Map(
    ((profiles ?? []) as Array<{ id: string; full_name: string; email: string }>).map((p) => [p.id, p]),
  );

  return ((submissions ?? []) as Submission[]).map((submission) => {
    const team = teamMap.get(submission.team_id);
    const leader = team ? profileMap.get(team.leader_id) : undefined;
    return {
      submission,
      teamName: team?.name ?? "Unknown team",
      teamCode: team?.team_code ?? "",
      leaderName: leader?.full_name ?? "Unknown",
      leaderEmail: leader?.email ?? "",
    };
  });
}

/** Signed download URL for a PowerPoint submission (admin or own team only). */
export async function getPresentationDownloadUrl(
  submission: Submission,
  requester: { role: string; teamId: string | null },
): Promise<string | null> {
  if (!submission.presentation_storage_path) return null;
  if (requester.role !== "admin" && requester.teamId !== submission.team_id) return null;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.storage
    .from(EVENT.storageBucket)
    .createSignedUrl(submission.presentation_storage_path, 60 * 10, { download: submission.presentation_file_name ?? true });
  return error ? null : data.signedUrl;
}
