import { getAuthContext } from "@/lib/data/auth";
import { getSupabaseServer } from "@/lib/supabase/server";
import { AttendanceAdmin } from "@/components/admin/attendance-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Attendance" };

export default async function AdminAttendancePage() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "admin") {
    return (
      <div className="surface p-8 text-center text-sm text-ash-300">
        Admin access required.
      </div>
    );
  }

  const supabase = await getSupabaseServer();
  if (!supabase) {
    return (
      <div className="surface p-8 text-center text-sm text-ash-300">
        Supabase is not configured.
      </div>
    );
  }

  const [statsRes, auditRes, membersRes] = await Promise.all([
    supabase.rpc("attendance_stats"),
    supabase.rpc("attendance_audit_history", { p_limit: 100 }),
    supabase.from("team_members").select("profile_id, teams!inner(id, name)"),
  ]);

  const members = (membersRes.data ?? []).map((row: Record<string, unknown>) => {
    const team = (row.teams as { id: string; name: string } | null) ?? { id: "", name: "" };
    return { profileId: row.profile_id as string, teamId: team.id, teamName: team.name };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">Attendance</h1>
        <p className="mt-1 text-sm text-ash-400">
          Attendance statistics, participant history and corrections. Events are driven by the configured Schedule.
        </p>
      </div>
      <AttendanceAdmin
        stats={(statsRes.data ?? []) as unknown as {
          schedule_item_id: string;
          event_title: string;
          category: string;
          starts_at: string;
          attended_count: number;
          total_members: number;
        }[]}
        audit={(auditRes.data ?? []) as unknown as {
          id: string;
          attendance_record_id: string | null;
          profile_id: string;
          profile_name: string | null;
          schedule_item_id: string;
          event_title: string;
          action: string;
          performed_by: string | null;
          performed_by_name: string | null;
          performed_at: string;
          note: string | null;
        }[]}
        members={members}
      />
    </div>
  );
}
