import Link from "next/link";
import { CalendarClock, CheckCircle2, Clock, Users } from "lucide-react";
import { ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getAdminSettings } from "@/lib/data/settings";
import { getAllTeams } from "@/lib/data/teams";
import { getAllSubmissions } from "@/lib/data/submissions";
import { formatTunis, isTopicRevealed, isPastDeadline, serverNow } from "@/lib/time";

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
  const revealed = isTopicRevealed(settings, now);

  const stats = [
    { label: "Teams", value: teams.length, icon: Users, href: "/admin/teams" },
    { label: "Submissions", value: submissions.length, icon: CheckCircle2, href: "/admin/submissions" },
    { label: "Not submitted", value: missing.length, icon: Clock, href: "/admin/submissions" },
    { label: "Topic status", value: revealed ? "Revealed" : "Hidden", icon: CalendarClock, href: "/admin/project" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <PixelLabel>{"// admin_overview"}</PixelLabel>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Admin <span className="text-crimson-400">dashboard</span>
        </h1>
        <p className="mt-2 max-w-2xl font-mono text-[11px] leading-relaxed text-ash-400">
          Manage teams, verify tickets, review submissions and control the event timeline.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="surface-elevated block p-6">
              <div className="flex items-center justify-between">
                <span className="label-sys !mb-0">{s.label}</span>
                <Icon className="h-5 w-5 text-crimson-400" />
              </div>
              <p className="mt-4 font-mono text-4xl font-black text-white">{s.value}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SysWindow title="admin.timeline">
          <div className="p-6 sm:p-8">
            <h2 className="font-display text-lg font-extrabold text-white">Event timeline</h2>
            <dl className="mt-5 space-y-4 font-mono text-sm">
              {[
                { label: "Topic reveal", value: formatTunis(settings.reveal_at) },
                { label: "Submission deadline", value: formatTunis(settings.deadline_at) },
                { label: "Countdown target", value: formatTunis(settings.countdown_target_at) },
                { label: "Topic published", value: settings.topic_published ? "Yes" : "No" },
                { label: "Registration", value: settings.registration_open ? "Open" : "Closed" },
              ].map((item) => (
                <div key={item.label} className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/60 pb-3 last:border-0 last:pb-0">
                  <dt className="text-xs font-semibold text-ash-400 uppercase tracking-[0.1em]">{item.label}</dt>
                  <dd className="font-bold text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
            <Link href="/admin/project" className="btn-secondary mt-5 !py-2 text-xs">Edit settings</Link>
          </div>
        </SysWindow>

        <SysWindow title="admin.missing_submissions">
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-white">Teams without a submission</h2>
              <span className="badge-sys badge-sys-crimson">{missing.length}</span>
            </div>
            {missing.length === 0 ? (
              <p className="mt-4 font-mono text-[11px] text-ash-400">All registered teams have submitted.</p>
            ) : (
              <ul className="mt-4 max-h-72 divide-y divide-ink-700/60 overflow-y-auto">
                {missing.map(({ team, leaderName }) => (
                  <li key={team.id} className="flex items-center justify-between gap-3 py-2.5 font-mono text-sm">
                    <div className="min-w-0">
                      <span className="font-bold text-white">{team.name}</span>
                      <span className="ml-2 text-[11px] text-crimson-300">{team.team_code}</span>
                      <p className="truncate text-[11px] text-ash-400">Leader: {leaderName}</p>
                    </div>
                    <span className="badge">{isPastDeadline(settings.deadline_at, now) ? "Late / closed" : "Pending"}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/submissions" className="btn-secondary mt-5 !py-2 text-xs">View all submissions</Link>
          </div>
        </SysWindow>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/admin/qr", title: "QR Verification", body: "Scan tickets and regenerate compromised QR tokens." },
          { href: "/admin/teams", title: "Teams & Members", body: "Inspect rosters, add/remove members and change team status." },
          { href: "/admin/announcements", title: "Announcements", body: "Publish updates shown on the home page." },
        ].map((link, i) => (
          <Link key={link.href} href={link.href} className="surface-elevated block p-6" style={{ animationDelay: `${i * 100}ms` }}>
            <h3 className="font-display text-lg font-extrabold text-white">{link.title}</h3>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-ash-400">{link.body}</p>
          </Link>
        ))}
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
