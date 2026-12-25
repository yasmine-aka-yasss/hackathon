import Link from "next/link";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  ScanLine,
  Users,
} from "lucide-react";
import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAdminSettings } from "@/lib/data/settings";
import { getAllTeams } from "@/lib/data/teams";
import { getAllSubmissions } from "@/lib/data/submissions";
import { formatTunis, isPastDeadline, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const now = serverNow();
  const [settings, teams, submissions] = await Promise.all([
    getAdminSettings(),
    getAllTeams(),
    getAllSubmissions(),
  ]);

  if (!settings) return <ErrorState title="Dashboard unavailable" message="Event settings could not be loaded." />;

  const submittedTeamIds = new Set(submissions.map((s) => s.submission.team_id));
  const missing = teams.filter((t) => !submittedTeamIds.has(t.team.id));
  const revealed = settings.topic_published;

  const metrics = [
    { label: "Teams", value: teams.length, icon: Users, href: "/admin/teams" },
    { label: "Submissions", value: submissions.length, icon: CheckCircle2, href: "/admin/submissions" },
    { label: "Not submitted", value: missing.length, icon: Clock, href: "/admin/submissions" },
    { label: "Topic", value: revealed ? "Revealed" : "Hidden", icon: CalendarClock, href: "/admin/project" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <PixelLabel>{"// admin_overview"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Admin <span className="text-crimson-400">dashboard</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-xs leading-relaxed text-ash-400">
          Manage teams, verify tickets, review submissions and control the event timeline.
        </p>
      </div>

      {/* Metric strip — full width, divided, not equal cards */}
      <div className="grid grid-cols-2 border-2 border-ink-700 bg-ink-900/90 lg:grid-cols-4">
        {metrics.map((m, i) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              href={m.href}
              className={`group flex items-center gap-3 p-4 transition-colors hover:bg-ink-800/60 sm:p-5 ${
                i > 0 ? "border-t-2 border-ink-700 lg:border-t-0" : ""
              } ${i % 2 === 1 ? "border-l-2 border-ink-700" : ""} lg:border-l-2`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-ink-600 bg-crimson-950/60 text-crimson-400 group-hover:text-crimson-300">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[10px] font-bold tracking-widest text-ash-400 uppercase">
                  {m.label}
                </span>
                <span className="mt-1 block font-display text-2xl font-extrabold text-white sm:text-3xl">{m.value}</span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: timeline + missing submissions */}
        <div className="space-y-6 lg:col-span-8">
          <SysWindow title="admin.timeline">
            <div className="p-5 sm:p-6">
              <h2 className="font-display text-lg font-extrabold text-white">Event timeline</h2>
              <dl className="mt-4 space-y-3 font-mono text-xs">
                {[
                  { label: "Topic reveal", value: formatTunis(settings.reveal_at) },
                  { label: "Submission deadline", value: formatTunis(settings.deadline_at) },
                  { label: "Countdown target", value: formatTunis(settings.countdown_target_at) },
                  { label: "Topic published", value: settings.topic_published ? "Yes" : "No" },
                  { label: "Registration", value: settings.registration_open ? "Open" : "Closed" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/60 pb-2.5 last:border-0 last:pb-0"
                  >
                    <dt className="text-ash-400 uppercase tracking-[0.1em]">{item.label}</dt>
                    <dd className="font-bold text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/admin/project" className="btn-secondary mt-4 !py-2 text-xs">
                Edit settings
              </Link>
            </div>
          </SysWindow>

          <SysWindow title="admin.missing_submissions">
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-extrabold text-white">Teams without a submission</h2>
                <span className="badge-sys badge-sys-crimson">{missing.length}</span>
              </div>
              {missing.length === 0 ? (
                <p className="mt-4 font-mono text-xs text-ash-400">All registered teams have submitted.</p>
              ) : (
                <ul className="mt-4 max-h-72 divide-y divide-ink-700/60 overflow-y-auto">
                  {missing.map(({ team, leaderName }) => (
                    <li key={team.id} className="flex items-center justify-between gap-3 py-2.5 font-mono text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-white">{team.name}</span>
                        <span className="ml-2 text-crimson-300">{team.team_code}</span>
                        <p className="truncate text-ash-400">Leader: {leaderName}</p>
                      </div>
                      <span className="badge">
                        {isPastDeadline(settings.deadline_at, now) ? "Late / closed" : "Pending"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/admin/submissions" className="btn-secondary mt-4 !py-2 text-xs">
                View all submissions
              </Link>
            </div>
          </SysWindow>
        </div>

        {/* Right: live monitor + quick links (fills the right column) */}
        <div className="space-y-6 lg:col-span-4">
          <TerminalBlock title="admin.monitor" footer={`now: ${formatTunis(new Date(now))}`}>
            <span className="terminal-crimson">$</span> admin status --verbose
            {"\n"}
            <span className="terminal-ok">[ok]</span> {teams.length} team(s) registered
            {"\n"}
            <span className="terminal-ok">[ok]</span> {submissions.length} submission(s) received
            {"\n"}
            <span className={missing.length > 0 ? "terminal-crimson" : "terminal-ok"}>
              [warn]</span> {missing.length} team(s) without submission
            {"\n"}
            <span className="terminal-ok">[ok]</span> topic {revealed ? "published" : "gated"}
            {"\n"}
            <span className="terminal-crimson">[info]</span> deadline {formatTunis(settings.deadline_at)}
            {"\n"}
            <span className="text-ash-500">_</span>
          </TerminalBlock>

          <SysWindow title="admin.quick_links">
            <div className="space-y-2 p-4">
              {[
                { href: "/admin/qr", label: "qr.verify / scan & regenerate", icon: ScanLine },
                { href: "/admin/teams", label: "teams.db / rosters & status", icon: Users },
                { href: "/admin/submissions", label: "submissions.files / review & download", icon: CheckCircle2 },
                { href: "/admin/announcements", label: "announcements.feed / publish", icon: Activity },
                { href: "/admin/project", label: "project.config / reveal & deadline", icon: Cpu },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group flex items-center justify-between gap-3 border-2 border-ink-700 bg-ink-950/60 px-3 py-2.5 transition-colors hover:border-crimson-600 hover:bg-ink-950"
                  >
                    <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-ash-300 group-hover:text-white">
                      <Icon className="h-4 w-4 shrink-0 text-crimson-400" />
                      <span className="truncate">{link.label}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ash-500 group-hover:text-crimson-300" />
                  </Link>
                );
              })}
            </div>
          </SysWindow>
        </div>
      </div>

      <TerminalBlock title="admin.heartbeat" footer="session: admin">
        <span className="terminal-crimson">$</span> admin status
        {"\n"}
        <span className="terminal-ok">[ok]</span> {teams.length} team(s), {submissions.length} submission(s)
        {"\n"}
        <span className="terminal-crimson">[warn]</span> {missing.length} team(s) without submission
        {"\n"}
        <span className="text-ash-500">_</span>
      </TerminalBlock>
    </div>
  );
}