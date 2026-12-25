"use client";

import { useState } from "react";
import { Download, ExternalLink, Github } from "lucide-react";
import type { AdminSubmissionRow } from "@/lib/data/submissions";
import type { AdminTeamRow } from "@/lib/data/teams";
import { formatTunis } from "@/lib/time";
import { EmptyState } from "@/components/state-cards";

export function SubmissionsList({
  rows,
  missingTeams,
}: {
  rows: AdminSubmissionRow[];
  missingTeams: AdminTeamRow[];
}) {
  const [filter, setFilter] = useState<"all" | "submitted" | "missing">("all");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { value: "all", label: `All teams (${rows.length + missingTeams.length})` },
          { value: "submitted", label: `Submitted (${rows.length})` },
          { value: "missing", label: `Missing (${missingTeams.length})` },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value as typeof filter)}
            className={filter === tab.value ? "btn-primary !py-1.5 text-xs" : "btn-secondary !py-1.5 text-xs"}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(filter === "all" || filter === "submitted") && (
        rows.length === 0 ? (
          <EmptyState title="No submissions yet" description="Submitted projects will appear here." />
        ) : (
          <div className="surface overflow-x-auto slide-up">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-ink-700/60 text-[10px] font-bold tracking-[0.15em] text-ash-400 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Team</th>
                  <th className="px-5 py-3.5">Presentation</th>
                  <th className="px-5 py-3.5">Repository</th>
                  <th className="px-5 py-3.5">Submitted (Tunis)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-700/60">
                {rows.map(({ submission, teamName, teamCode, leaderName }) => (
                  <tr key={submission.id} className="hover:bg-ink-850/60 transition-colors duration-200">
                    <td className="px-5 py-4">
                      <p className="font-bold text-white">{teamName}</p>
                      <p className="mono text-[11px] text-crimson-300">{teamCode}</p>
                      <p className="text-xs text-ash-400">Leader: {leaderName}</p>
                    </td>
                    <td className="px-5 py-4">
                      {submission.presentation_type === "powerpoint" ? (
                        <a
                          href={`/api/files/${submission.team_id}`}
                          className="inline-flex items-center gap-1.5 text-crimson-300 hover:text-crimson-400 transition-colors duration-200"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {submission.presentation_file_name ?? "Download PowerPoint"}
                        </a>
                      ) : (
                        <a
                          href={submission.presentation_url ?? "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-crimson-300 hover:text-crimson-400 transition-colors duration-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {submission.presentation_type === "canva" ? "Canva" : "Google Slides"}
                        </a>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <a
                        href={submission.repository_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-crimson-300 hover:text-crimson-400 transition-colors duration-200"
                      >
                        <Github className="h-3.5 w-3.5" /> Open repo
                      </a>
                    </td>
                    <td className="px-5 py-4 text-xs text-ash-300">
                      <p>{formatTunis(submission.updated_at)}</p>
                      <p className="mt-1 text-[11px] text-ash-400">First: {formatTunis(submission.submitted_at)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {(filter === "all" || filter === "missing") && (
        <div className="surface p-6 sm:p-8 slide-up" style={{ animationDelay: "100ms" }}>
          <h2 className="text-base font-bold text-white">Teams that have not submitted</h2>
          {missingTeams.length === 0 ? (
            <p className="mt-3 text-sm text-ash-400">Every registered team has submitted.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink-700/60">
              {missingTeams.map(({ team, leaderName, leaderEmail, members }) => (
                <li key={team.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <span className="font-bold text-white">{team.name}</span>
                    <span className="badge ml-2">{team.team_code}</span>
                    <p className="mt-1 text-xs text-ash-400">
                      {leaderName} ({leaderEmail}) · {members.length} members
                    </p>
                  </div>
                  <span className="badge-crimson text-[10px]">Not submitted</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
