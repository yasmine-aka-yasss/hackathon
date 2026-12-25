import Link from "next/link";
import { ArrowRight, Calendar, Clock, Megaphone, Pin, Terminal, Ticket, Trophy, Users } from "lucide-react";
import { Countdown } from "@/components/countdown";
import { Alert, EmptyState, ErrorState } from "@/components/state-cards";
import { SysWindow } from "@/components/os/window";
import { GlitchText } from "@/components/os/glitch-text";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { EVENT } from "@/lib/config";
import { getAnnouncements } from "@/lib/data/content";
import { getPublicSettings } from "@/lib/data/settings";
import { formatTunis, serverNow } from "@/lib/time";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: Users,
    label: "Register your team",
    description:
      "Team leaders sign up and create one team of 2–5 members. Invite teammates by email — they join automatically once they sign up with the invited address.",
    href: "/register/choice",
    wide: true,
  },
  {
    icon: Ticket,
    label: "QR ticket",
    description:
      "Every registered team receives a unique, cryptographically random QR ticket. Present it at check-in; staff scan it to verify attendance and view your roster.",
    href: "/ticket",
    wide: false,
  },
  {
    icon: Trophy,
    label: "Project brief",
    description:
      "The challenge topic, objectives, requirements and grading criteria are revealed at the scheduled time. Nothing is sent to your browser before the reveal.",
    href: "/project",
    wide: false,
  },
  {
    icon: ArrowRight,
    label: "Submission",
    description:
      "Submit one presentation (Canva, Google Slides or PowerPoint) and one GitHub repository. Editable by the team leader until the server-enforced deadline.",
    href: "/submission",
    wide: true,
  },
] as const;

export default async function HomePage() {
  const now = serverNow();
  const [{ settings, error: settingsError }, { items: announcements, error: announcementsError }] =
    await Promise.all([getPublicSettings(), getAnnouncements()]);

  return (
    <div className="relative">
      {/* Left vertical activity rail (decorative, hidden on small screens) */}
      <aside
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-16 z-0 hidden h-[calc(100vh-4rem)] w-16 flex-col items-center gap-4 border-r-2 border-ink-700/60 bg-ink-950/50 py-6 font-mono text-[9px] text-ash-500/60 xl:flex"
      >
        <span className="rotate-180 tracking-[0.3em]">SYS_LOG</span>
        <span className="h-px flex-1 bg-gradient-to-b from-transparent via-crimson-800 to-transparent" />
        <Terminal className="h-4 w-4 text-crimson-700/60" />
      </aside>

      <div className="relative z-10">
        {/* HERO — full-bleed asymmetric */}
        <section className="relative overflow-hidden border-b-2 border-ink-700">
          <div className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-crimson-700/25 blur-[110px]" />
          <div className="pointer-events-none absolute bottom-0 -left-24 h-[300px] w-[300px] rounded-full bg-crimson-900/30 blur-[90px]" />

          <div className="relative mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="grid items-center gap-10 lg:grid-cols-[1.6fr_1fr]">
              <div className="order-1">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span className="badge-sys badge-sys-crimson">{EVENT.club} presents</span>
                  <span className="font-mono text-[10px] text-ash-400">v2.5 // ONLINE</span>
                </div>
                <h1 className="font-display text-[15vw] font-extrabold leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-8xl">
                  <GlitchText className="text-white">{`${EVENT.name}.`}</GlitchText>
                </h1>
                <p className="mt-4 font-display text-xl font-medium text-crimson-300 sm:text-2xl">{EVENT.tagline}</p>
                <p className="mt-5 max-w-xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">
                  {EVENT.description} Form a team of {EVENT.minTeamSize}–{EVENT.maxTeamSize}, solve the challenge revealed
                  on stage, and ship your presentation and repository before the deadline.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/register/choice" className="btn-sys btn-sys-primary !px-5 !py-3 text-sm">
                    REGISTER YOUR TEAM <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/login" className="btn-sys !px-5 !py-3 text-sm">
                    MEMBER SIGN IN
                  </Link>
                </div>
                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] text-ash-500">
                  <span>MIN {EVENT.minTeamSize} MEMBERS</span>
                  <span>MAX {EVENT.maxTeamSize} MEMBERS</span>
                  <span>TZ:AFRICA/TUNIS</span>
                </div>
              </div>

              <div className="order-2 lg:pl-4">
                <div className="relative">
                  <SysWindow title="system_countdown" className="relative z-10 rotate-[-1deg]">
                    <Countdown target={settings?.countdown_target_at} initialNow={now} label="EVENT COUNTDOWN" />
                    <div className="mt-4 grid gap-3 border-t-2 border-ink-700 pt-4 font-mono text-[11px] sm:grid-cols-2">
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
                  <div className="absolute -bottom-4 -right-4 -z-0 hidden h-full w-full border-2 border-crimson-800/60 bg-crimson-950/30 lg:block" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {settingsError && (
          <div className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6 lg:px-10">
            <Alert>Setup notice: {settingsError}</Alert>
          </div>
        )}

        {/* FEATURES — asymmetric mosaic, varied spans + overlaps */}
        <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <PixelLabel>{"// platform_features"}</PixelLabel>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                How the member platform works
              </h2>
            </div>
            <Terminal className="h-6 w-6 text-crimson-700/70" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {FEATURES.map((item, i) => {
              const Icon = item.icon;
              const spanClass = item.wide ? "md:col-span-12" : i === 1 ? "md:col-span-7" : "md:col-span-5";
              return (
                <div
                  key={item.href}
                  className={`${spanClass} ${i === 3 ? "md:col-span-12" : ""}`}
                  style={i === 2 ? { transform: "translateY(24px)" } : undefined}
                >
                  <div className="window h-full p-5 transition-colors duration-200 hover:border-crimson-500/60 sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center border-2 border-ink-600 bg-crimson-950 text-crimson-400">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[10px] text-ash-500">
                        0{i + 1}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-white">{item.label}</h3>
                    <p className="mt-2 font-mono text-[11px] leading-relaxed text-ash-400">{item.description}</p>
                    {item.href === "/register/choice" && (
                      <Link href={item.href} className="btn-sys btn-sys-primary mt-5 !py-2 text-[11px]">
                        GET STARTED <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ANNOUNCEMENTS — terminal log feed */}
        <section className="border-t-2 border-ink-700 bg-ink-950/60">
          <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
            <div className="mb-8 flex items-center gap-3">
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
              <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <article key={a.id} className="window p-5">
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        {a.pinned && (
                          <span className="badge-sys badge-sys-crimson">
                            <Pin className="h-3 w-3" /> PINNED
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-ash-500">[{formatTunis(a.created_at)}]</span>
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-white">{a.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed text-ash-300">{a.body}</p>
                    </article>
                  ))}
                </div>

                {/* Side system log (decorative-ish but real system info) */}
                <TerminalBlock
                  title="system_log"
                  className="self-start"
                  footer="stream: live"
                >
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
    </div>
  );
}
