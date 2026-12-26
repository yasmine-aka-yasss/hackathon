import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Calendar,
  Clock,
  Megaphone,
  Pin,
} from "lucide-react";
import { Countdown } from "@/components/countdown";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { TerminalBlock } from "@/components/os/terminal-block";
import { EVENT } from "@/lib/config";
import { getAnnouncements } from "@/lib/data/content";
import { getPublicSettings } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const now = serverNow();
  const [{ settings, error: settingsError }, { items: announcements, error: announcementsError }] =
    await Promise.all([getPublicSettings(), getAnnouncements()]);

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      {settingsError && (
        <div className="page-container border-b-2 border-ink-700 bg-transparent/80 pt-4">
          <Alert>Setup notice: {settingsError}</Alert>
        </div>
      )}

      {/* HERO — full-bleed asymmetric: stacked pixel headline + live system window */}
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-crimson-700/20 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 -left-32 h-[320px] w-[320px] rounded-full bg-crimson-900/30 blur-[100px]" aria-hidden="true" />

        <div className="page-container relative grid items-start gap-8 py-10 lg:grid-cols-[1.35fr_1fr] lg:gap-12 lg:py-16">
          <div className="order-1">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="badge-sys badge-sys-crimson">{EVENT.club} presents</span>
              <span className="font-mono text-xs text-ash-400">v2.5 // ONLINE</span>
            </div>

             <h1 className="hero-title text-[clamp(2.5rem,8vw,4.5rem)]">
               <span>HACK</span>
               <span>THE</span>
               <span>SYSTEM</span>
             </h1>

            <p className="mt-4 font-body text-lg text-crimson-300 sm:text-xl">{EVENT.tagline}</p>
            <p className="mt-4 max-w-xl font-body text-sm leading-relaxed text-ash-300 sm:text-base">
              {EVENT.description} Form a team of {EVENT.minTeamSize}–{EVENT.maxTeamSize}, solve the challenge revealed
              on stage, and ship your presentation and repository before the deadline.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register" className="btn-sys btn-sys-primary !px-5 !py-3 text-sm">
                REGISTER YOUR TEAM <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/login" className="btn-sys !px-5 !py-3 text-sm">
                MEMBER SIGN IN
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-ash-400">
              <span>MIN {EVENT.minTeamSize} MEMBERS</span>
              <span>MAX {EVENT.maxTeamSize} MEMBERS</span>
              <span>TZ:AFRICA/TUNIS</span>
            </div>
          </div>

          <div className="order-2 lg:pl-4">
            <div className="relative">
              <SysWindow title="system_countdown" className="relative z-10 -rotate-[1deg]">
                <Countdown target={settings?.countdown_target_at} initialNow={now} label="EVENT COUNTDOWN" />
                <div className="mt-4 grid gap-3 border-t-2 border-ink-700 pt-4 font-mono text-xs sm:grid-cols-2">
                  <div className="flex items-start gap-2 text-ash-300">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
                    <span>
                      REVEAL: <span className="font-bold text-white">{formatTunis(settings?.reveal_at)}</span>
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-ash-300">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-crimson-400" />
                    <span>
                      DEADLINE: <span className="font-bold text-white">{formatTunis(settings?.deadline_at)}</span>
                    </span>
                  </div>
                </div>
              </SysWindow>
              <div
                className="absolute -bottom-4 -right-4 -z-0 hidden h-full w-full border-2 border-crimson-800/60 bg-crimson-950/30 lg:block"
                aria-hidden="true"
              />
            </div>

            <div className="mt-4 border-2 border-ink-700 bg-transparent/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-crimson-400 uppercase">
                  <Activity className="h-4 w-4" /> system_monitor
                </span>
                <span className="font-mono text-xs text-ash-500">LIVE</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ash-400">REVEAL</dt>
                  <dd className="text-white">{settings?.topic_published ? "ON" : "GATED"}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ash-400">REGISTRATION</dt>
                  <dd className="text-white">{settings?.registration_open ? "OPEN" : "CLOSED"}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ash-400">SUBMISSIONS</dt>
                  <dd className="text-white">
                    {settings?.deadline_at && new Date(settings.deadline_at).getTime() > now ? "OPEN" : "CLOSED"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ash-400">COUNTDOWN</dt>
                  <dd className="text-white">{formatTunis(settings?.countdown_target_at)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ANNOUNCEMENTS — feed + live system log */}
      <section className="border-t-2 border-ink-700 bg-transparent/70">
        <div className="page-container py-10 lg:py-16">
          <div className="mb-8 flex flex-wrap items-center gap-3">
            <Megaphone className="h-6 w-6 text-crimson-500" />
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Announcements</h2>
          </div>

          {announcementsError ? (
            <ErrorState title="Announcements unavailable" message={announcementsError} />
          ) : announcements.length === 0 ? (
            <EmptyState
              title="NO ANNOUNCEMENTS YET"
              description="Event updates will appear here as they are published."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="space-y-3">
                {announcements.map((a) => (
                  <article key={a.id} className="window p-5">
                    <div className="mb-3 flex flex-wrap items-center gap-3">
                      {a.pinned && (
                        <span className="badge-sys badge-sys-crimson">
                          <Pin className="h-3 w-3" /> PINNED
                        </span>
                      )}
                      <span className="font-mono text-xs text-ash-500">[{formatTunis(a.created_at)}]</span>
                    </div>
                    <h3 className="font-display text-xl font-extrabold text-white">{a.title}</h3>
                    <p className="mt-2 whitespace-pre-wrap font-body text-sm leading-relaxed text-ash-300">{a.body}</p>
                  </article>
                ))}
              </div>

              <TerminalBlock title="system_log" className="self-start" footer="stream: live">
                <span className="terminal-crimson">$</span> cybertrace status --verbose
                {"\n"}
                <span className="terminal-ok">[ok]</span> platform running
                {"\n"}
                <span className="terminal-crimson">[warn]</span> topic visibility gated by reveal time
                {"\n"}
                <span className="terminal-ok">[ok]</span> auth active
                {"\n"}
                <span className="terminal-crimson">[info]</span> {announcements.length} announcement(s) published
                {"\n"}
                <span className="text-ash-500">_</span>
              </TerminalBlock>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}