import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Megaphone,
  Pin,
  Terminal,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import { Countdown } from "@/components/countdown";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { EVENT } from "@/lib/config";
import { getAnnouncements } from "@/lib/data/content";
import { getPublicSettings } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";

const REVEALED_ITEMS = [
  "Challenge topic and objectives",
  "Submission requirements and constraints",
  "Grading criteria and weights",
];

const ICON_STRIP = [
  { href: "/", label: "HOME", icon: Terminal },
  { href: "/schedule", label: "SCHEDULE", icon: Calendar },
  { href: "/about", label: "ABOUT", icon: Cpu },
  { href: "/ticket", label: "TICKET", icon: Ticket },
  { href: "/project", label: "PROJECT", icon: Trophy },
  { href: "/submission", label: "SUBMIT", icon: ArrowRight },
] as const;

export default async function HomePage() {
  const now = serverNow();
  const [{ settings, error: settingsError }, { items: announcements, error: announcementsError }] =
    await Promise.all([getPublicSettings(), getAnnouncements()]);

  return (
    <div className="wallpaper relative min-h-[calc(100vh-8rem)]">
      {settingsError && (
        <div className="border-b-2 border-ink-700 bg-ink-950/80 px-4 pt-4 sm:px-6 lg:px-10">
          <Alert>Setup notice: {settingsError}</Alert>
        </div>
      )}

      {/* HERO — full-bleed asymmetric: stacked pixel headline + live system window */}
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-crimson-700/20 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 -left-32 h-[320px] w-[320px] rounded-full bg-crimson-900/30 blur-[100px]" aria-hidden="true" />

        <div className="relative grid items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:gap-12 lg:px-10 lg:py-16">
          <div className="order-1">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="badge-sys badge-sys-crimson">{EVENT.club} presents</span>
              <span className="font-mono text-xs text-ash-400">v2.5 // ONLINE</span>
            </div>

            <h1 className="hero-title text-[clamp(2.5rem,8vw,4.5rem)]">
              <span>SYSTEM</span>
              <span>FAILURE</span>
              <span>IS ART</span>
            </h1>

            <p className="mt-4 font-body text-lg text-crimson-300 sm:text-xl">{EVENT.tagline}</p>
            <p className="mt-4 max-w-xl font-body text-sm leading-relaxed text-ash-300 sm:text-base">
              {EVENT.description} Form a team of {EVENT.minTeamSize}–{EVENT.maxTeamSize}, solve the challenge revealed
              on stage, and ship your presentation and repository before the deadline.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register/choice" className="btn-sys btn-sys-primary !px-5 !py-3 text-sm">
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

            <div className="mt-4 border-2 border-ink-700 bg-ink-950/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-crimson-400 uppercase">
                  <Activity className="h-4 w-4" /> system_monitor
                </span>
                <span className="font-mono text-[10px] text-ash-500">LIVE</span>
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

      {/* FEATURES — asymmetric 12-col mosaic with full-width banner bands */}
      <section className="border-b-2 border-ink-700 bg-ink-950/40">
        <div className="px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <PixelLabel>{"// platform_features"}</PixelLabel>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                How the member platform works
              </h2>
            </div>
            <Terminal className="h-6 w-6 text-crimson-700/70" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
            {/* Register — full-width banner */}
            <div className="md:col-span-12">
              <Link
                href="/register/choice"
                className="surface-elevated group flex h-full flex-col justify-between gap-4 p-5 transition-colors duration-200 hover:border-crimson-500/70 sm:p-6 md:flex-row md:items-center"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-crimson-800 bg-crimson-950/60 text-crimson-400">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="mb-1 flex items-center gap-3">
                      <span className="font-mono text-[10px] text-ash-500">01</span>
                      <h3 className="font-display text-lg font-extrabold text-white">Register your team</h3>
                    </div>
                    <p className="font-body text-sm leading-relaxed text-ash-300">
                      Team leaders sign up and create one team of {EVENT.minTeamSize}–{EVENT.maxTeamSize} members.
                      Invite teammates by email — they join automatically once they sign up with the invited address.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 self-start border-2 border-ash-200/60 bg-ink-800 px-4 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase md:self-auto">
                  GET STARTED <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>

            {/* QR — 5 cols */}
            <div className="md:col-span-5">
              <div className="surface flex h-full flex-col p-5 transition-colors duration-200 hover:border-crimson-500/60 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center border-2 border-ink-600 bg-crimson-950 text-crimson-400">
                    <Ticket className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs text-ash-500">02</span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-white">QR ticket</h3>
                <p className="mt-2 flex-1 font-body text-sm leading-relaxed text-ash-300">
                  Every registered team receives a unique, cryptographically random QR ticket. Present it at
                  check-in; staff scan it to verify attendance and view your roster.
                </p>
                <Link href="/ticket" className="btn-secondary mt-5 !py-2 text-xs">
                  VIEW MY TICKET <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Project — 7 cols, with revealed list */}
            <div className="md:col-span-7">
              <div className="surface flex h-full flex-col p-5 transition-colors duration-200 hover:border-crimson-500/60 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center border-2 border-ink-600 bg-crimson-950 text-crimson-400">
                    <Trophy className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-xs text-ash-500">03</span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-white">Project brief</h3>
                <p className="mt-2 flex-1 font-body text-sm leading-relaxed text-ash-300">
                  The challenge topic, objectives, requirements and grading criteria are revealed at the scheduled
                  time. Nothing is sent to your browser before the reveal.
                </p>
                <ul className="mt-4 space-y-1.5 border-t-2 border-ink-700 pt-3 font-mono text-xs">
                  {REVEALED_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-ash-300">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crimson-400" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink-700 pt-3">
                  <span className="font-mono text-xs text-ash-400">
                    REVEAL: <span className="font-bold text-white">{formatTunis(settings?.reveal_at)}</span>
                  </span>
                  <Link href="/project" className="btn-secondary !py-1.5 text-xs">
                    OPEN BRIEF <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Submission — full-width split band */}
            <div className="md:col-span-12">
              <div className="surface grid h-full gap-4 p-5 transition-colors duration-200 hover:border-crimson-500/60 sm:p-6 lg:grid-cols-2">
                <div className="border-2 border-ink-700 bg-ink-950/60 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center border-2 border-ink-600 bg-crimson-950 text-crimson-400">
                      <Trophy className="h-4 w-4" />
                    </span>
                    <h3 className="font-display text-base font-extrabold text-white">One presentation</h3>
                  </div>
                  <p className="font-body text-sm leading-relaxed text-ash-300">
                    Canva link, Google Slides link, or a PowerPoint upload. Exactly one presentation per team.
                  </p>
                </div>
                <div className="border-2 border-ink-700 bg-ink-950/60 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center border-2 border-ink-600 bg-crimson-950 text-crimson-400">
                      <Terminal className="h-4 w-4" />
                    </span>
                    <h3 className="font-display text-base font-extrabold text-white">One repository</h3>
                  </div>
                  <p className="font-body text-sm leading-relaxed text-ash-300">
                    A public GitHub repository URL. Editable by the team leader until the server-enforced deadline.
                  </p>
                </div>
                <div className="lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-mono text-xs text-ash-400">
                      SUBMIT AFTER REVEAL ONLY · DEADLINE <span className="font-bold text-white">{formatTunis(settings?.deadline_at)}</span>
                    </p>
                    <Link href="/submission" className="btn-primary !py-2 text-xs">
                      OPEN SUBMISSION <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop icon strip */}
          <div className="mt-10 flex flex-wrap gap-2 border-t-2 border-ink-700 pt-6">
            {ICON_STRIP.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="desktop-icon group w-20 border-2 border-transparent px-2 py-2 hover:border-ink-600 hover:bg-ink-900/60"
              >
                <span className="flex h-10 w-10 items-center justify-center border-2 border-ink-600 bg-ink-800 text-crimson-400 group-hover:border-crimson-600 group-hover:text-crimson-300">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="desktop-icon-label">{label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ANNOUNCEMENTS — feed + live system log */}
      <section className="border-t-2 border-ink-700 bg-ink-950/70">
        <div className="px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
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