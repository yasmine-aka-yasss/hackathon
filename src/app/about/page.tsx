import { Award, Calendar, ExternalLink, Mail, Target, Users } from "lucide-react";
import { CLUB, EVENT } from "@/lib/config";
import { SysWindow } from "@/components/os/window";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";

export const metadata = { title: "About" };

const GALLERY = [
  { src: "/gallery/ctf-night.svg", caption: "CyberTrace CTF — 120+ competitors" },
  { src: "/gallery/build-night.svg", caption: "Build Night — prototypes in one evening" },
  { src: "/gallery/workshop.svg", caption: "Secure Web Workshop — hands-on learning" },
];

export default function AboutPage() {
  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -left-24 top-0 h-[360px] w-[360px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="relative mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
          <PixelLabel>{"// about_the_club"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {EVENT.club}
          </h1>
          <p className="mt-4 max-w-3xl font-mono text-[11px] leading-relaxed text-ash-400 sm:text-sm">{CLUB.mission}</p>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-10 px-4 py-10 sm:px-6 lg:px-10 lg:py-14">
        <SysWindow title="club.achievements">
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-8 lg:grid-cols-12">
            {CLUB.achievements.map((text, i) => (
              <div
                key={text}
                className={`window p-6 ${i === 0 ? "md:col-span-12" : i === 1 ? "md:col-span-7" : "md:col-span-5"}`}
                style={i === 2 ? { transform: "translateY(24px)" } : undefined}
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center border-2 border-crimson-800 bg-crimson-950 text-crimson-400">
                  <Award className="h-5 w-5" />
                </div>
                <p className="font-display text-lg font-extrabold text-white">{text.split(" ")[0]}</p>
                <p className="mt-1 font-mono text-[11px] leading-relaxed text-ash-400">{text}</p>
                <span className="sr-only">Achievement {i + 1}</span>
              </div>
            ))}
          </div>
        </SysWindow>

        <div className="grid gap-6 lg:grid-cols-2">
          <SysWindow title="club.activities" className="order-1 lg:-translate-y-2">
            <div className="p-6 sm:p-8">
              <h2 className="flex items-center gap-2.5 font-display text-xl font-extrabold text-white">
                <Users className="h-5 w-5 text-crimson-400" /> What we do
              </h2>
              <ul className="mt-5 space-y-3 font-mono text-[11px] leading-relaxed text-ash-300">
                {CLUB.activities.map((a) => (
                  <li key={a} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-crimson-600" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SysWindow>

          <SysWindow title="club.past_events" className="order-2 lg:translate-y-4">
            <div className="p-6 sm:p-8">
              <h2 className="flex items-center gap-2.5 font-display text-xl font-extrabold text-white">
                <Calendar className="h-5 w-5 text-crimson-400" /> Past events
              </h2>
              <ul className="mt-5 divide-y divide-ink-700/60">
                {CLUB.pastEvents.map((e) => (
                  <li key={e.name} className="py-4">
                    <p className="font-display font-bold text-white">{e.name}</p>
                    <p className="mt-1 font-mono text-[11px] text-ash-400">{e.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          </SysWindow>
        </div>

        <SysWindow title="club.gallery">
          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <PixelLabel>{"// gallery"}</PixelLabel>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Photos from past editions
                </h2>
              </div>
              <p className="font-mono text-[10px] font-semibold tracking-[0.15em] text-ash-500 uppercase">
                Replace artwork in public/gallery/
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-12">
            {GALLERY.map((photo, i) => (
              <figure
                key={photo.src}
                className={`window overflow-hidden ${i === 0 ? "md:col-span-7" : i === 1 ? "md:col-span-5" : "md:col-span-12"}`}
                style={i === 2 ? { transform: "translateY(24px)" } : undefined}
              >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.caption} className="aspect-[16/10] w-full object-cover" />
                  <figcaption className="border-t-2 border-ink-700 px-4 py-3 font-mono text-[11px] font-semibold text-ash-300">
                    {photo.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </SysWindow>

        <SysWindow title="club.connect">
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-2.5">
              <Target className="h-5 w-5 text-crimson-400" />
              <h2 className="font-display text-xl font-extrabold text-white">Connect with {EVENT.club}</h2>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href={`mailto:${CLUB.contactEmail}`} className="btn-primary !py-2 text-xs">
                <Mail className="h-3.5 w-3.5" /> {CLUB.contactEmail}
              </a>
              {CLUB.socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary !py-2 text-xs"
                >
                  {s.label} <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </SysWindow>

        <TerminalBlock title="club.telemetry" footer="read-only">
          <span className="terminal-crimson">$</span> about --club {EVENT.club}
          {"\n"}
          <span className="terminal-ok">[ok]</span> mission loaded
          {"\n"}
          <span className="terminal-crimson">[info]</span> {CLUB.achievements.length} achievement(s), {CLUB.pastEvents.length} past event(s)
          {"\n"}
          <span className="text-ash-500">_</span>
        </TerminalBlock>
      </div>
    </div>
  );
}
