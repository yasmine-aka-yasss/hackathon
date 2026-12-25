import Link from "next/link";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Cpu,
  ExternalLink,
  ScanLine,
  Users,
} from "lucide-react";
import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { StatusLED } from "@/components/os/status-bar";
import { getAdminSettings } from "@/lib/data/settings";
import { getAllTeams } from "@/lib/data/teams";
import { getAllSubmissions } from "@/lib/data/submissions";
import { getAnnouncements } from "@/lib/data/content";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { formatTunis, isPastDeadline, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Overview" };

interface ActivityEvent {
  kind: string;
  text: string;
  at: string;
  href: string;
}

export default async function AdminOverviewPage() {
  const now = serverNow();
  const [settings, teams, submissions, announcements, verificationResult] = await Promise.all([
    getAdminSettings(),
    getAllTeams(),
    getAllSubmissions(),
    getAnnouncements(),
    getSupabaseAdmin()
      .from("ticket_verifications")
      .select("team_id, verified_at")
      .order("verified_at", { ascending: false })
      .limit(6),
  ]);

  if (!settings) return <ErrorState title="Dashboard unavailable" message="Event settings could not be loaded." />;

  const submittedTeamIds = new Set(submissions.map((s) => s.submission.team_id));
  const missing = teams.filter((t) => !submittedTeamIds.has(t.team.id));
  const totalMembers = teams.reduce((sum, row) => sum + row.members.length, 0);
  const completion = teams.length ? Math.round((submissions.length / teams.length) * 100) : 0;
  const revealed = settings.topic_published;
  const deadlinePassed = isPastDeadline(settings.deadline_at, now);
  const teamNames = new Map(teams.map(({ team }) => [team.id, team.name]));

  const activity: ActivityEvent[] = [
    ...submissions.slice(0, 5).map((row) => ({
      kind: "SUBMIT",
      text: `${row.teamName} updated project`,
      at: row.submission.updated_at,
      href: "/admin/submissions",
    })),
    ...(verificationResult.data ?? []).map((v) => ({
      kind: "TICKET",
      text: `${teamNames.get(v.team_id as string) ?? "Team"} ticket verified`,
      at: v.verified_at as string,
      href: "/admin/qr",
    })),
    ...announcements.items.slice(0, 5).map((a) => ({
      kind: "BROADCAST",
      text: a.title,
      at: a.created_at,
      href: "/admin/announcements",
    })),
    ...teams.slice(0, 5).map(({ team }) => ({
      kind: "REGISTER",
      text: `${team.name} joined (${team.team_code})`,
      at: team.created_at,
      href: "/admin/teams",
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 5);

  const metrics = [
    { label: "Teams", value: teams.length, detail: "registered rosters", href: "/admin/teams" },
    { label: "Members", value: totalMembers, detail: "participants", href: "/admin/teams" },
    { label: "Submissions", value: submissions.length, detail: "projects received", href: "/admin/submissions" },
    { label: "Outstanding", value: missing.length, detail: "awaiting upload", href: "/admin/submissions" },
  ];

  const quickLinks = [
    { href: "/admin/qr", label: "qr.verify / scan & regenerate", icon: ScanLine },
    { href: "/admin/teams", label: "teams.db / rosters & status", icon: Users },
    { href: "/admin/submissions", label: "submissions.files / review & download", icon: CheckCircle2 },
    { href: "/admin/announcements", label: "announcements.feed / publish", icon: Activity },
    { href: "/admin/schedule", label: "schedule.grid / timeline items", icon: CalendarClock },
    { href: "/admin/project", label: "project.config / reveal & deadline", icon: Cpu },
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink-700 pb-5">
        <div>
          <PixelLabel>{"// admin_overview"}</PixelLabel>
          <h1 className="mt-2 font-display font-extrabold tracking-tight text-white">
            Admin <span className="text-crimson-400">control system</span>
          </h1>
          <p className="mt-3 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
            Manage teams, verify tickets, review submissions and control the event timeline.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 border-2 border-crimson-700/70 bg-crimson-950/70 px-3 py-2 font-mono text-xs font-bold tracking-widest text-crimson-200 uppercase">
          <StatusLED on label="SYSTEM ONLINE" />
        </div>
      </header>

      {/* Primary telemetry (wide) + live system monitor (narrow) */}
      <div className="grid gap-6 xl:grid-cols-12 xl:items-stretch">
        <SysWindow title="admin.telemetry" className="xl:col-span-8" padding="p-0">
          <div className="grid grid-cols-2 sm:grid-cols-4">
            {metrics.map((m, i) => (
              <Link
                key={m.label}
                href={m.href}
                className={`group block p-5 transition-colors hover:bg-ink-800/70 ${
                  i > 0 ? "border-t-2 border-ink-700 sm:border-t-0" : ""
                } ${i % 2 === 1 ? "border-l-2 border-ink-700" : ""} ${i >= 2 ? "sm:border-l-2" : ""}`}
              >
                <span className="block font-mono text-xs font-bold tracking-[0.15em] text-ash-400 uppercase">
                  {m.label}
                </span>
                <span className="mt-2 block font-display text-[36px] leading-none font-extrabold text-white group-hover:text-crimson-300">
                  {m.value}
                </span>
                <span className="mt-2 block font-mono text-xs text-ash-400">{m.detail}</span>
              </Link>
            ))}
          </div>
          <div className="border-t-2 border-ink-700 bg-transparent/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <span className="block font-mono text-xs font-bold tracking-[0.15em] text-ash-400 uppercase">
                  Submission integrity
                </span>
                <span className="mt-1 block font-display text-2xl font-extrabold text-crimson-300">
                  {completion}%
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold tracking-wider text-ash-300 uppercase">
                <span className="badge">Topic: {revealed ? "published" : "gated"}</span>
                <span className={`badge ${deadlinePassed ? "badge-sys-crimson" : ""}`}>
                  Deadline: {deadlinePassed ? "closed" : "open"}
                </span>
              </div>
            </div>
            <div className="loading-bar mt-4" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100}>
              <div className="loading-bar-fill" style={{ width: `${completion}%` }} />
            </div>
          </div>
        </SysWindow>

        <TerminalBlock
          title="admin.monitor"
          className="flex flex-col xl:col-span-4 [&>pre]:flex-1"
          footer={`now: ${formatTunis(new Date(now))}`}
        >
          <span className="terminal-crimson">$</span> admin status --verbose
          {"\n"}
          <span className="terminal-ok">[ok]</span> {teams.length} team(s) registered
          {"\n"}
          <span className="terminal-ok">[ok]</span> {totalMembers} participant(s) online roster
          {"\n"}
          <span className="terminal-ok">[ok]</span> {submissions.length} submission(s) received
          {"\n"}
          <span className={missing.length > 0 ? "terminal-crimson" : "terminal-ok"}>
            [{missing.length > 0 ? "warn" : "ok"}]</span> {missing.length} team(s) pending
          {"\n"}
          <span className="terminal-ok">[ok]</span> topic {revealed ? "published" : "gated"}
          {"\n"}
          <span className="terminal-crimson">[info]</span> deadline {formatTunis(settings.deadline_at)}
          {"\n"}
          <span className="text-ash-500">_</span>
        </TerminalBlock>
      </div>

      {/* Asymmetrical command sections: 7 / 5 */}
      <div className="grid gap-6 xl:grid-cols-12 xl:items-start">
        <div className="min-w-0 space-y-6 xl:col-span-7">
          <SysWindow title="admin.timeline">
            <div className="p-5 sm:p-6">
              <h2 className="font-display font-extrabold text-white">Event timeline</h2>
              <dl className="mt-4 space-y-3 font-mono text-sm">
                {[
                  { label: "Topic reveal", value: formatTunis(settings.reveal_at) },
                  { label: "Submission deadline", value: formatTunis(settings.deadline_at) },
                  { label: "Countdown target", value: formatTunis(settings.countdown_target_at) },
                  { label: "Topic published", value: revealed ? "Yes" : "No" },
                  { label: "Registration", value: settings.registration_open ? "Open" : "Closed" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/60 pb-2.5 last:border-0 last:pb-0"
                  >
                    <dt className="text-xs font-bold tracking-[0.12em] text-ash-400 uppercase">{item.label}</dt>
                    <dd className="font-bold text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/admin/project" className="btn-secondary mt-5 !py-2 text-ui">
                Edit settings
              </Link>
            </div>
          </SysWindow>

          <SysWindow title="admin.missing_submissions">
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display font-extrabold text-white">Teams without a submission</h2>
                <span className="badge-sys badge-sys-crimson">{missing.length}</span>
              </div>
              {missing.length === 0 ? (
                <p className="mt-4 font-mono text-sm text-ash-400">All registered teams have submitted.</p>
              ) : (
                <ul className="mt-4 max-h-72 divide-y divide-ink-700/60 overflow-y-auto">
                  {missing.map(({ team, leaderName }) => (
                    <li key={team.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 font-mono text-sm">
                      <div className="min-w-0">
                        <span className="font-bold text-white">{team.name}</span>
                        <span className="ml-2 text-crimson-300">{team.team_code}</span>
                        <p className="truncate text-xs text-ash-400">Leader: {leaderName}</p>
                      </div>
                      <span className="badge">
                        {deadlinePassed ? "Late / closed" : "Pending"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/admin/submissions" className="btn-secondary mt-5 !py-2 text-ui">
                View all submissions
              </Link>
            </div>
          </SysWindow>
        </div>

        <div className="min-w-0 space-y-6 xl:col-span-5">
          <SysWindow title="admin.quick_links">
            <div className="p-5 sm:p-6">
              <h2 className="font-display font-extrabold text-white">Quick links</h2>
              <div className="mt-4 space-y-2">
                {quickLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="group flex items-center justify-between gap-3 border-2 border-ink-700 bg-transparent/70 px-3 py-2.5 transition-colors hover:border-crimson-600 hover:bg-transparent"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 font-mono text-sm text-ash-300 group-hover:text-white">
                        <Icon className="h-4 w-4 shrink-0 text-crimson-400" />
                        <span className="truncate">{link.label}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ash-500 group-hover:text-crimson-300" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </SysWindow>

          <SysWindow title="admin.recent_activity">
            <div className="p-5 sm:p-6">
              <h2 className="font-display font-extrabold text-white">Recent activity</h2>
              {activity.length === 0 ? (
                <p className="mt-4 font-mono text-sm text-ash-400">[idle] no events recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-ink-700/60">
                  {activity.map((event, index) => (
                    <li key={`${event.kind}-${event.at}-${index}`} className="py-2.5 font-mono text-sm">
                      <Link href={event.href} className="group block hover:text-white">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold tracking-[0.12em] text-crimson-300 uppercase">
                            {event.kind}
                          </span>
                          <span className="text-xs text-ash-400">{formatTunis(event.at)}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-ash-200 group-hover:text-white">{event.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </SysWindow>
        </div>
      </div>
    </div>
  );
}
