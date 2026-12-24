import { Award, Calendar, ExternalLink, Mail, Target, Users } from "lucide-react";
import { CLUB, EVENT } from "@/lib/config";

export const metadata = { title: "About" };

const GALLERY = [
  { src: "/gallery/ctf-night.svg", caption: "CyberTrace CTF — 120+ competitors" },
  { src: "/gallery/build-night.svg", caption: "Build Night — prototypes in one evening" },
  { src: "/gallery/workshop.svg", caption: "Secure Web Workshop — hands-on learning" },
];

export default function AboutPage() {
  return (
    <div className="space-y-12">
      <section className="surface overflow-hidden">
        <div className="border-b border-ink-700/70 bg-gradient-to-r from-crimson-950/70 via-ink-900 to-ink-900 px-6 py-10 sm:px-10">
          <span className="badge-crimson">About the club</span>
          <h1 className="page-title mt-4">{EVENT.club}</h1>
          <p className="page-subtitle max-w-3xl">{CLUB.mission}</p>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-3 sm:p-10">
          {CLUB.achievements.map((text, i) => (
            <div key={text} className="surface-muted p-5">
              <Award className="h-5 w-5 text-crimson-400" />
              <p className="mt-3 text-lg font-bold text-white">{text.split(" ")[0]}</p>
              <p className="mt-1 text-xs text-ash-400">{text}</p>
              <span className="sr-only">Achievement {i + 1}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="surface p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Users className="h-5 w-5 text-crimson-400" /> What we do
          </h2>
          <ul className="mt-5 space-y-3 text-sm text-ash-300">
            {CLUB.activities.map((a) => (
              <li key={a} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-crimson-600" />
                {a}
              </li>
            ))}
          </ul>
        </div>

        <div className="surface p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <Calendar className="h-5 w-5 text-crimson-400" /> Past events
          </h2>
          <ul className="mt-5 divide-y divide-ink-700/60">
            {CLUB.pastEvents.map((e) => (
              <li key={e.name} className="py-3">
                <p className="font-semibold text-white">{e.name}</p>
                <p className="mt-1 text-sm text-ash-400">{e.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-white">Photos from past editions</h2>
        <p className="mt-1 text-xs text-ash-400">Replace the artwork in <code className="text-crimson-300">public/gallery/</code> with club photos.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {GALLERY.map((photo) => (
            <figure key={photo.src} className="surface overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={photo.caption} className="aspect-[16/10] w-full object-cover" />
              <figcaption className="px-4 py-3 text-xs text-ash-300">{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="surface p-6 sm:p-8">
        <h2 className="flex items-center gap-2 text-xl font-bold text-white">
          <Target className="h-5 w-5 text-crimson-400" /> Connect with {EVENT.club}
        </h2>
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
      </section>
    </div>
  );
}
