"use client";

import { useState, useTransition } from "react";
import { Alert, EmptyState } from "@/components/state-cards";
import { removeAttendanceAction } from "@/lib/actions/attendance";

export interface StatsRow {
  schedule_item_id: string;
  event_title: string;
  category: string;
  starts_at: string;
  attended_count: number;
  total_members: number;
}

export interface AuditRow {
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
}

export interface MemberRow {
  profileId: string;
  teamId: string;
  teamName: string;
}

export function AttendanceAdmin({ stats, audit, members }: { stats: StatsRow[]; audit: AuditRow[]; members: MemberRow[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ schedule_item_id: string; event_title: string; category: string; starts_at: string; attended: boolean; recorded_by: string | null; recorded_by_name: string | null; recorded_at: string | null }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const loadHistory = () => {
    if (!selected) return;
    startTransition(async () => {
      setError(null);
      const { getSupabaseAdmin } = await import("@/lib/supabase/admin");
      const { data, error: e } = await getSupabaseAdmin().rpc("participant_attendance_history", {
        p_profile_id: selected,
      });
      if (e) setError(e.message);
      else setHistory((data ?? []) as typeof history);
    });
  };

  const remove = (eventId: string) => {
    if (!selected) return;
    if (!confirm("Remove this attendance record? It will be audited.")) return;
    startTransition(async () => {
      const res = await removeAttendanceAction(null, { profileId: selected, scheduleItemId: eventId, note: "admin correction" });
      if (!res.ok) setError(res.message ?? "Could not remove attendance.");
      else loadHistory();
    });
  };

  return (
    <div className="space-y-6">
      {error && <Alert>{error}</Alert>}

      <div className="surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Event statistics</h2>
        {stats.length === 0 ? (
          <EmptyState title="No attendance events scheduled" description="Add dinner or coffee-break events in Schedule to track attendance." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left font-mono text-xs text-ash-400 uppercase tracking-wider">
                  <th className="pb-2">Event</th>
                  <th className="pb-2">Type</th>
                  <th className="pb-2">When</th>
                  <th className="pb-2">Attended</th>
                  <th className="pb-2">Not attended</th>
                  <th className="pb-2">%</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((row) => {
                  const pct = row.total_members > 0 ? Math.round((row.attended_count / row.total_members) * 100) : 0;
                  return (
                    <tr key={row.schedule_item_id} className="border-t border-ink-700/60">
                      <td className="py-2 font-bold text-white">{row.event_title}</td>
                      <td className="text-ash-300">{row.category}</td>
                      <td className="text-ash-300">{new Date(row.starts_at).toLocaleString("en-GB", { timeZone: "Africa/Tunis" })}</td>
                      <td className="text-crimson-300">{row.attended_count}</td>
                      <td className="text-ash-400">{row.total_members - row.attended_count}</td>
                      <td className="font-bold text-white">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Participant history</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <select
            className="field flex-1 min-w-[260px]"
            value={selected ?? ""}
            onChange={(e) => setSelected(e.target.value || null)}
          >
            <option value="">Select a participant…</option>
            {members.map((m) => (
              <option key={m.profileId} value={m.profileId}>{m.profileId} · {m.teamName}</option>
            ))}
          </select>
          <button type="button" className="btn-primary !py-2 text-ui" onClick={loadHistory} disabled={!selected || pending}>
            Load history
          </button>
        </div>
        {history && (
          <ul className="mt-4 space-y-2 text-sm">
            {history.map((row) => (
              <li key={row.schedule_item_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-700/60 py-2">
                <span>
                  <span className="font-bold text-white">{row.event_title}</span>
                  <span className="ml-2 text-xs text-ash-400">{row.category}</span>
                </span>
                <span className="flex items-center gap-2">
                  {row.attended ? (
                    <span className="badge-crimson text-xs">Attended</span>
                  ) : (
                    <span className="text-xs text-ash-400">Not attended</span>
                  )}
                  <button type="button" className="btn-secondary !py-1 text-xs" disabled={pending} onClick={() => remove(row.schedule_item_id)}>
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="surface p-6 sm:p-8">
        <h2 className="text-lg font-bold text-white">Audit history</h2>
        {audit.length === 0 ? (
          <EmptyState title="No audit entries" description="Attendance corrections will appear here." />
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left font-mono text-xs text-ash-400 uppercase">
                  <th className="pb-2">When</th>
                  <th className="pb-2">Participant</th>
                  <th className="pb-2">Event</th>
                  <th className="pb-2">Action</th>
                  <th className="pb-2">By</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((row) => (
                  <tr key={row.id} className="border-t border-ink-700/60">
                    <td className="py-2 text-ash-300">{new Date(row.performed_at).toLocaleString()}</td>
                    <td className="text-white">{row.profile_name ?? row.profile_id}</td>
                    <td className="text-ash-300">{row.event_title}</td>
                    <td className="text-crimson-300">{row.action}</td>
                    <td className="text-ash-400">{row.performed_by_name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
