import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { SubmissionForm } from "@/components/submission/submission-form";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAuthContext } from "@/lib/data/auth";
import { getAdminSettings } from "@/lib/data/settings";
import { getTeamContext } from "@/lib/data/teams";
import { getPresentationDownloadUrl, getSubmissionByTeam } from "@/lib/data/submissions";
import { canSubmitForTeam } from "@/lib/rules";
import { formatTunis, isTopicRevealed, serverNow } from "@/lib/time";
import { redirect } from "next/navigation";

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
    redirect("/admin/submissions");
  }

  const { team, members } = await getTeamContext(ctx.profile);
  if (!team) {
    return (
      <EmptyState
        title="No team found"
        description="Only registered teams can submit a project. Create your team first."
        action={{ href: "/register/choice", label: "Create your team" }}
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
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// {team.team_code}"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Project <span className="text-crimson-400">submission</span>
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
            One presentation (Canva, Google Slides or PowerPoint) and one GitHub repository per team. Editable until the
            deadline.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-8 px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="window p-5">
            <p className="label-sys">Status</p>
            <p className="mt-1">
              {submission ? <span className="badge-success">Submitted</span> : <span className="badge-sys">Not submitted</span>}
            </p>
          </div>
          <div className="window p-5">
            <p className="label-sys">Submitted / last updated</p>
            <p className="mt-1 font-mono text-sm text-white">{submission ? formatTunis(submission.updated_at) : "—"}</p>
          </div>
          <div className="window p-5">
            <p className="label-sys">Deadline (Africa/Tunis)</p>
            <p className="mt-1 font-mono text-sm text-white">{formatTunis(settings.deadline_at)}</p>
          </div>
        </div>

        {!revealed ? (
          <SysWindow title="submission.locked">
            <div className="px-6 py-12 text-center sm:px-10">
              <span className="badge-sys badge-sys-crimson">Locked</span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-white">
                Submissions open when the topic is revealed
              </h2>
              <p className="mx-auto mt-3 max-w-lg font-mono text-[11px] leading-relaxed text-ash-400">
                The topic has not been revealed yet. Come back after the reveal time to submit your presentation and
                repository.
              </p>
              <div className="mt-6 flex justify-center">
                <Countdown target={settings.reveal_at} initialNow={now} label="Opens in" />
              </div>
            </div>
          </SysWindow>
        ) : !permission.allowed && !submission ? (
          <SysWindow title="submission.denied">
            <div className="p-6 sm:p-8">
              <Alert>
                {permission.reason}. {!isLeader && "Only the team leader can submit."}
              </Alert>
            </div>
          </SysWindow>
        ) : (
          <SysWindow title={submission ? "submission.edit" : "submission.create"}>
            <div className="border-b-2 border-ink-700 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-white">
                    {submission ? "Edit your submission" : "Submit your project"}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-ash-400">
                    {isLeader
                      ? "You are the team leader. Changes can be saved until the deadline."
                      : "Read-only view for team members."}
                  </p>
                </div>
                <Countdown target={settings.deadline_at} initialNow={now} label="Deadline in" compact />
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {permission.allowed && isLeader ? (
                <SubmissionForm existing={submission} editable />
              ) : (
                <div className="space-y-4">
                  {!permission.allowed && (
                    <Alert tone="info">
                      {permission.reason}. Your existing submission is shown below in read-only mode.
                    </Alert>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="window-sunken p-4">
                      <p className="label-sys">Presentation</p>
                      {submission?.presentation_type === "powerpoint" ? (
                        downloadUrl ? (
                          <a
                            href={downloadUrl}
                            className="font-mono text-sm text-crimson-300 hover:text-crimson-400 hover:underline"
                            target="_blank"
                            rel="noreferrer"
                          >
                            {submission.presentation_file_name ?? "Download PowerPoint"} ↗
                          </a>
                        ) : (
                          <span className="font-mono text-sm text-white">{submission?.presentation_file_name ?? "PowerPoint file"}</span>
                        )
                      ) : submission?.presentation_url ? (
                        <a
                          href={submission.presentation_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-sm text-crimson-300 hover:text-crimson-400 hover:underline"
                        >
                          Open {submission.presentation_type === "canva" ? "Canva" : "Google Slides"} ↗
                        </a>
                      ) : (
                        <span className="font-mono text-sm text-ash-400">—</span>
                      )}
                    </div>
                    <div className="window-sunken p-4">
                      <p className="label-sys">GitHub repository</p>
                      <a
                        href={submission?.repository_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all font-mono text-sm text-crimson-300 hover:text-crimson-400 hover:underline"
                      >
                        {submission?.repository_url ?? "—"}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </SysWindow>
        )}

        <TerminalBlock title="submission.footer" footer="clock: server">
          <span className="text-ash-400">
            Deadlines are enforced by server time in Africa/Tunis.{" "}
            <Link href="/project" className="font-bold text-crimson-300 hover:text-crimson-400 hover:underline">
              View the project brief
            </Link>
          </span>
        </TerminalBlock>
      </div>
    </div>
  );
}
