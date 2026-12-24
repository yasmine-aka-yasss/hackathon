import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { SubmissionForm } from "@/components/submission/submission-form";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { getAuthContext } from "@/lib/data/auth";
import { getAdminSettings } from "@/lib/data/settings";
import { getTeamContext } from "@/lib/data/teams";
import { getPresentationDownloadUrl, getSubmissionByTeam } from "@/lib/data/submissions";
import { canSubmitForTeam } from "@/lib/rules";
import { formatTunis, isTopicRevealed, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submission" };

export default async function SubmissionPage() {
  const now = serverNow();
  const [ctx, settings] = await Promise.all([getAuthContext(), getAdminSettings()]);

  if (!settings) {
    return <ErrorState title="Submissions unavailable" message="Event settings could not be loaded." />;
  }
  if (!ctx) {
    return <ErrorState title="Sign in required" message="Sign in to view or submit your project." retryHref="/login" />;
  }
  if (ctx.profile.role === "admin") {
    return (
      <EmptyState
        title="Admin view"
        description="Review and download team submissions in the admin dashboard."
        action={{ href: "/admin/submissions", label: "Open submissions" }}
      />
    );
  }

  const { team, members } = await getTeamContext(ctx.profile);
  if (!team) {
    return (
      <EmptyState
        title="No team found"
        description="Only registered teams can submit a project. Create your team first."
        action={{ href: "/register", label: "Create your team" }}
      />
    );
  }

  const submission = await getSubmissionByTeam(team.id);
  const isLeader = ctx.profile.role === "leader" && team.leader_id === ctx.userId;
  const revealed = isTopicRevealed(settings, now);
  const permission = canSubmitForTeam(ctx.profile.role, isLeader, settings, members.length, now);
  const downloadUrl = submission
    ? await getPresentationDownloadUrl(submission, { role: ctx.profile.role, teamId: team.id })
    : null;

  return (
    <div className="space-y-8">
      <div>
        <span className="badge-crimson">{team.team_code}</span>
        <h1 className="page-title mt-4">Project submission</h1>
        <p className="page-subtitle">
          One presentation (Canva, Google Slides or PowerPoint) and one GitHub repository per team.
          Editable until the deadline.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="surface-muted p-5">
          <p className="label">Status</p>
          <p className="mt-1">
            {submission ? <span className="badge-success">Submitted</span> : <span className="badge">Not submitted</span>}
          </p>
        </div>
        <div className="surface-muted p-5">
          <p className="label">Submitted / last updated</p>
          <p className="mt-1 text-sm text-white">
            {submission ? formatTunis(submission.updated_at) : "—"}
          </p>
        </div>
        <div className="surface-muted p-5">
          <p className="label">Deadline (Africa/Tunis)</p>
          <p className="mt-1 text-sm text-white">{formatTunis(settings.deadline_at)}</p>
        </div>
      </div>

      {!revealed ? (
        <div className="surface px-6 py-10 text-center">
          <span className="badge-crimson">Locked</span>
          <h2 className="mt-4 text-xl font-semibold text-white">Submissions open when the topic is revealed</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-ash-400">
            The topic has not been revealed yet. Come back after the reveal time to submit your presentation and
            repository.
          </p>
          <div className="mt-6 flex justify-center">
            <Countdown target={settings.reveal_at} initialNow={now} label="Opens in" />
          </div>
        </div>
      ) : !permission.allowed && !submission ? (
        <Alert>
          {permission.reason}. {!isLeader && "Only the team leader can submit."}
        </Alert>
      ) : (
        <div className="surface p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-ink-700/70 pb-5">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {submission ? "Edit your submission" : "Submit your project"}
              </h2>
              <p className="mt-1 text-xs text-ash-400">
                {isLeader
                  ? "You are the team leader. Changes can be saved until the deadline."
                  : "Read-only view for team members."}
              </p>
            </div>
            <Countdown target={settings.deadline_at} initialNow={now} label="Deadline in" compact />
          </div>

          {permission.allowed && isLeader ? (
            <SubmissionForm existing={submission} editable />
          ) : (
            <div className="space-y-4">
              {!permission.allowed && (
                <Alert tone="info">
                  {permission.reason}. Your existing submission is shown below in read-only mode.
                </Alert>
              )}
              <div className="surface-muted grid gap-4 p-5 sm:grid-cols-2">
                <div>
                  <p className="label">Presentation</p>
                  {submission?.presentation_type === "powerpoint" ? (
                    downloadUrl ? (
                      <a href={downloadUrl} className="text-sm text-crimson-300 hover:underline" target="_blank" rel="noreferrer">
                        {submission.presentation_file_name ?? "Download PowerPoint"} ↗
                      </a>
                    ) : (
                      <span className="text-sm text-white">{submission?.presentation_file_name ?? "PowerPoint file"}</span>
                    )
                  ) : submission?.presentation_url ? (
                    <a href={submission.presentation_url} target="_blank" rel="noopener noreferrer" className="text-sm text-crimson-300 hover:underline">
                      Open {submission.presentation_type === "canva" ? "Canva" : "Google Slides"} ↗
                    </a>
                  ) : (
                    <span className="text-sm text-ash-400">—</span>
                  )}
                </div>
                <div>
                  <p className="label">GitHub repository</p>
                  <a href={submission?.repository_url} target="_blank" rel="noopener noreferrer" className="text-sm text-crimson-300 hover:underline">
                    {submission?.repository_url ?? "—"}
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-center text-xs text-ash-400">
        Deadlines are enforced by server time in Africa/Tunis. <Link href="/project" className="text-crimson-300 hover:underline">View the project brief</Link>
      </p>
    </div>
  );
}
