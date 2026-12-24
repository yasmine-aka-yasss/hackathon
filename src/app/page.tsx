import Link from "next/link";
import { ArrowRight, Calendar, Clock, Megaphone, Pin, Ticket, Trophy, Users } from "lucide-react";
import { Countdown } from "@/components/countdown";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { EVENT } from "@/lib/config";
import { getAnnouncements } from "@/lib/data/content";
import { getPublicSettings } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";

const QUICK_LINKS = [
  { href: "/register", label: "Register your team", icon: Users, description: `Create one team of ${EVENT.minTeamSize}–${EVENT.maxTeamSize} members.` },
  { href: "/ticket", label: "QR ticket", icon: Ticket, description: "Your auto-generated check-in pass." },
  { href: "/project", label: "Project brief", icon: Trophy, description: "Topic, requirements and grading criteria." },
  { href: "/submission", label: "Submission", icon: ArrowRight, description: "Presentation and GitHub repository." },
];

export default async function HomePage() {
  const now = serverNow();
  const [{ settings, error: settingsError }, { items: announcements, error: announcementsError }] =
    await Promise.all([getPublicSettings(), getAnnouncements()]);

  return (
    <div className="space-y-12">
      <section className="surface relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-crimson-700/20 blur-3xl" />
        <div className="grid gap-10 px-6 py-12 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-16">
          <div>
            <span className="badge-crimson">{EVENT.club} presents</span>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
              {EVENT.name}<span className="text-crimson-500">.</span>
            </h1>
            <p className="mt-3 text-lg font-semibold text-crimson-300">{EVENT.tagline}</p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-ash-300 sm:text-base">
              {EVENT.description} Form a team of {EVENT.minTeamSize}–{EVENT.maxTeamSize}, solve the challenge revealed
              on stage, and ship your presentation and repository before the deadline.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary">Register your team</Link>
              <Link href="/schedule" className="btn-secondary">View schedule</Link>
            </div>
          </div>

          <div className="surface-muted border-crimson-900/60 p-6">
            <Countdown target={settings?.countdown_target_at} initialNow={now} label="Event countdown" />
            <div className="mt-6 grid gap-3 border-t border-ink-700/70 pt-5 text-xs sm:grid-cols-2">
              <div className="flex items-start gap-2 text-ash-300">
                <Calendar className="mt-0.5 h-4 w-4 text-crimson-400" />
                <span>Reveal: {formatTunis(settings?.reveal_at)}</span>
              </div>
              <div className="flex items-start gap-2 text-ash-300">
                <Clock className="mt-0.5 h-4 w-4 text-crimson-400" />
                <span>Deadline: {formatTunis(settings?.deadline_at)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {settingsError && (
        <Alert>
          Setup notice: {settingsError}
        </Alert>
      )}

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="badge-crimson">Get started</span>
            <h2 className="mt-3 text-2xl font-bold text-white">Everything you need</h2>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="surface group p-5 transition hover:border-crimson-700">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson-950 text-crimson-400 ring-1 ring-crimson-800/60">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-semibold text-white group-hover:text-crimson-300">{item.label}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ash-400">{item.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-crimson-400" />
          <h2 className="text-2xl font-bold text-white">Announcements</h2>
        </div>
        {announcementsError ? (
          <ErrorState title="Announcements unavailable" message={announcementsError} />
        ) : announcements.length === 0 ? (
          <EmptyState title="No announcements yet" description="Event updates will appear here as they are published." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {announcements.map((a) => (
              <article key={a.id} className="surface p-6">
                <div className="flex flex-wrap items-center gap-2">
                  {a.pinned && <span className="badge-crimson"><Pin className="h-3 w-3" /> Pinned</span>}
                  <span className="text-xs text-ash-400">{formatTunis(a.created_at)}</span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{a.title}</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ash-300">{a.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
