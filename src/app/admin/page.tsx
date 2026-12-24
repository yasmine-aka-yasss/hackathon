import Link from "next/link";
import { CalendarClock, CheckCircle2, Clock, Users } from "lucide-react";
import { ErrorState } from "@/components/state-cards";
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
        <span className="badge-crimson">Overview</span>
        <h1 className="page-title mt-4">Admin dashboard</h1>
        <p className="page-subtitle">Manage teams, verify tickets, review submissions and control the event timeline.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} href={s.href} className="surface p-5 transition hover:border-crimson-700">
              <div className="flex items-center justify-between">
                <span className="label !mb-0">{s.label}</span>
                <Icon className="h-4 w-4 text-crimson-400" />
              </div>
              <p className="mt-3 text-3xl font-bold text-white">{s.value}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="surface p-6">
          <h2 className="text-lg font-semibold text-white">Event timeline</h2>
          <dl className="mt-5 space-y-4 text-sm">
            {[
              { label: "Topic reveal", value: formatTunis(settings.reveal_at) },
              { label: "Submission deadline", value: formatTunis(settings.deadline_at) },
              { label: "Countdown target", value: formatTunis(settings.countdown_target_at) },
              { label: "Topic published", value: settings.topic_published ? "Yes" : "No" },
              { label: "Registration", value: settings.registration_open ? "Open" : "Closed" },
            ].map((item) => (
              <div key={item.label} className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-700/60 pb-3 last:border-0 last:pb-0">
                <dt className="text-ash-400">{item.label}</dt>
                <dd className="font-medium text-white">{item.value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/admin/project" className="btn-secondary mt-5 !py-2 text-xs">Edit settings</Link>
        </div>

        <div className="surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Teams without a submission</h2>
            <span className="badge-crimson">{missing.length}</span>
          </div>
          {missing.length === 0 ? (
            <p className="mt-4 text-sm text-ash-400">All registered teams have submitted.</p>
          ) : (
            <ul className="mt-4 max-h-72 divide-y divide-ink-700/60 overflow-y-auto">
              {missing.map(({ team, leaderName }) => (
                <li key={team.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <span className="font-medium text-white">{team.name}</span>
                    <span className="ml-2 font-mono text-xs text-crimson-300">{team.team_code}</span>
                    <p className="truncate text-xs text-ash-400">Leader: {leaderName}</p>
                  </div>
                  <span className="badge">{isPastDeadline(settings.deadline_at, now) ? "Late / closed" : "Pending"}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/submissions" className="btn-secondary mt-5 !py-2 text-xs">View all submissions</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/qr" className="surface p-5 hover:border-crimson-700">
          <h3 className="font-semibold text-white">QR Verification</h3>
          <p className="mt-1 text-xs text-ash-400">Scan tickets and regenerate compromised QR tokens.</p>
        </Link>
        <Link href="/admin/teams" className="surface p-5 hover:border-crimson-700">
          <h3 className="font-semibold text-white">Teams & Members</h3>
          <p className="mt-1 text-xs text-ash-400">Inspect rosters, add/remove members and change team status.</p>
        </Link>
        <Link href="/admin/announcements" className="surface p-5 hover:border-crimson-700">
          <h3 className="font-semibold text-white">Announcements</h3>
          <p className="mt-1 text-xs text-ash-400">Publish updates shown on the home page.</p>
        </Link>
      </div>
    </div>
  );
}
