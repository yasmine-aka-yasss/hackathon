"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Crown, ExternalLink, RefreshCw, Trash2, UserMinus, UserPlus, Ban } from "lucide-react";
import { setTeamStatusAction } from "@/lib/actions/teams";
import { regenerateQrTokenAction } from "@/lib/actions/qr";
import {
  adminAddMemberAction,
  adminRemoveMemberAction,
  adminDeleteTeamAction,
  addToBlacklistAction,
} from "@/lib/actions/admin";
import { EVENT } from "@/lib/config";
import type { AdminTeamRow } from "@/lib/data/teams";
import type { TeamStatus } from "@/lib/types";
import { Alert, EmptyState } from "@/components/state-cards";
import { IDLE_STATE } from "@/lib/actions/types";

export function TeamsManager({ rows }: { rows: AdminTeamRow[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [inviteEmails, setInviteEmails] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: boolean; error?: string; message?: string; data?: unknown }>, success: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await action();
      setFeedback(res.ok ? { tone: "success", text: success } : { tone: "error", text: res.error ?? "Action failed." });
    });
  };

  if (rows.length === 0) {
    return <EmptyState title="No teams yet" description="Teams appear here as soon as leaders register." />;
  }

  return (
    <div className="space-y-4">
      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

      <div className="surface overflow-x-auto slide-up">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-ink-700/60 text-xs font-bold tracking-[0.15em] text-ash-400 uppercase">
            <tr>
              <th className="px-5 py-3.5">Team</th>
              <th className="px-5 py-3.5">Leader</th>
              <th className="px-5 py-3.5">Members</th>
              <th className="px-5 py-3.5">Submission</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700/60">
            {rows.map(({ team, members, leaderName, leaderEmail, hasSubmission }) => {
              const isOpen = expanded === team.id;
              return (
                <tr key={team.id} className="align-top hover:bg-ink-850/60 transition-colors duration-200">
                  <td className="px-5 py-4">
                    <p className="font-bold text-white">{team.name}</p>
                    <p className="mono text-sm text-crimson-300">{team.team_code}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-white">{leaderName}</p>
                    <p className="text-sm text-ash-400">{leaderEmail}</p>
                  </td>
                  <td className="px-5 py-4 text-white">
                    {members.length}/{EVENT.maxTeamSize}
                  </td>
                  <td className="px-5 py-4">
                    {hasSubmission ? <span className="badge-success">Submitted</span> : <span className="badge">Missing</span>}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Status for ${team.name}`}
                      disabled={pending}
                      value={team.status}
                      onChange={(e) => {
                        const fd = new FormData();
                        fd.set("teamId", team.id);
                        fd.set("status", e.target.value as TeamStatus);
                        run(() => setTeamStatusAction(fd), "Team status updated.");
                      }}
                      className="field !w-auto !py-1.5 text-xs capitalize"
                    >
                      <option value="registered">Registered</option>
                      <option value="verified">Verified</option>
                      <option value="disqualified">Disqualified</option>
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : team.id)}
                      className="btn-secondary !px-3 !py-1.5 text-ui"
                    >
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      {isOpen ? "Hide" : "Manage"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {expanded && (() => {
        const row = rows.find((r) => r.team.id === expanded);
        if (!row) return null;
        const { team, members } = row;
        return (
          <div className="surface p-6 sm:p-8 slide-up">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-700/60 pb-5">
              <div>
                <h2 className="text-lg font-bold text-white">{team.name}</h2>
                <p className="mt-1 text-sm text-ash-400">ID: <span className="mono text-ash-300">{team.id}</span></p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/ticket/${team.qr_token}`} target="_blank" className="btn-secondary !py-1.5 text-ui">
                  <ExternalLink className="h-3.5 w-3.5" /> Virtual ticket
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => regenerateQrTokenAction(team.id), "QR token regenerated. The previous ticket link is now invalid.")}
                  className="btn-secondary !py-1.5 text-ui"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Regenerate QR
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (!confirm(`Delete team "${team.name}" and its submission? This cannot be undone.`)) return;
                    const fd = new FormData();
                    fd.set("teamId", team.id);
                    run(() => adminDeleteTeamAction(fd), "Team deleted.");
                  }}
                  className="btn-danger !py-1.5 text-ui"
                >
                  <Trash2 className="h-4 w-4" /> Delete team
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="text-xs font-bold tracking-[0.15em] text-white uppercase">Members ({members.length}/{EVENT.maxTeamSize})</h3>
                <ul className="mt-3 divide-y divide-ink-700/60">
                  {members.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <span className="font-bold text-white">{m.full_name}</span>
                        {m.is_leader && <span className="badge-crimson text-xs ml-2 !py-0.5"><Crown className="h-3 w-3" /> Leader</span>}
                        <p className="truncate text-sm mono text-ash-400">{m.email}</p>
                      </div>
                      {!m.is_leader && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={pending || members.length <= EVENT.minTeamSize}
                            onClick={() => {
                              const fd = new FormData();
                              fd.set("teamId", team.id);
                              fd.set("profileId", m.id);
                              run(() => adminRemoveMemberAction(fd), `Removed ${m.full_name} from the team.`);
                            }}
                            className="btn-danger !px-2.5 !py-1 text-ui"
                            title={members.length <= EVENT.minTeamSize ? "Minimum 2 members" : "Remove member"}
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => {
                              if (!confirm(`Block ${m.full_name} (${m.email})? They will be removed from the team and unable to sign in or register again.`)) return;
                              const fd = new FormData();
                              fd.set("email", m.email);
                              fd.set("reason", "Blocked by administrator from teams management.");
                              run(() => addToBlacklistAction(IDLE_STATE, fd), `Blocked ${m.full_name}.`);
                              // Also remove from team
                              const removeFd = new FormData();
                              removeFd.set("teamId", team.id);
                              removeFd.set("profileId", m.id);
                              run(() => adminRemoveMemberAction(removeFd), `Removed ${m.full_name} from the team.`);
                            }}
                            className="btn-danger !px-2.5 !py-1 text-ui"
                            title="Block member (add to blacklist)"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-[0.15em] text-white uppercase">
                  <UserPlus className="h-4 w-4 text-crimson-400" /> Add / invite a member
                </h3>
                <p className="mt-1 text-sm text-ash-400">
                  Existing accounts join immediately; new users are linked when they sign up with this email.
                </p>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData();
                    fd.set("teamId", team.id);
                    fd.set("email", inviteEmails[team.id] ?? "");
                    run(() => adminAddMemberAction(fd), "Member added / invitation sent.");
                    setInviteEmails((prev) => ({ ...prev, [team.id]: "" }));
                  }}
                >
                  <input
                    type="email"
                    required
                    disabled={pending || members.length >= EVENT.maxTeamSize}
                    value={inviteEmails[team.id] ?? ""}
                    onChange={(e) => setInviteEmails((prev) => ({ ...prev, [team.id]: e.target.value }))}
                    className="field flex-1"
                    placeholder="member@example.com"
                  />
                  <button type="submit" className="btn-primary !py-2 text-ui" disabled={pending || members.length >= EVENT.maxTeamSize}>
                    Add
                  </button>
                </form>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
