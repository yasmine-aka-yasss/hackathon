import { CalendarDays, Clock, MapPin } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { PixelLabel } from "@/components/os/pixel-label";
import { TerminalBlock } from "@/components/os/terminal-block";
import { getSchedule } from "@/lib/data/content";
import { SCHEDULE_CATEGORY_LABELS } from "@/lib/schedule-categories";
import type { ScheduleItem } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule" };

function tunisDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Tunis",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

function timeRange(item: ScheduleItem): string {
  const opts: Intl.DateTimeFormatOptions = { timeZone: "Africa/Tunis", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  const start = new Intl.DateTimeFormat("en-GB", opts).format(new Date(item.starts_at));
  const end = new Intl.DateTimeFormat("en-GB", opts).format(new Date(item.ends_at));
  return `${start} – ${end}`;
}

export default async function SchedulePage() {
  const { items, error } = await getSchedule();

  const groups = new Map<string, ScheduleItem[]>();
  for (const item of items) {
    const day = tunisDay(item.starts_at);
    groups.set(day, [...(groups.get(day) ?? []), item]);
  }

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <section className="relative overflow-hidden border-b-2 border-ink-700">
        <div className="pointer-events-none absolute -right-24 top-0 h-[340px] w-[340px] rounded-full bg-crimson-700/20 blur-[110px]" />
        <div className="page-container relative py-12 lg:py-16">
          <PixelLabel>{"// event_timeline"}</PixelLabel>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Schedule
          </h1>
          <p className="mt-4 max-w-2xl font-mono text-sm leading-relaxed text-ash-400">
            Activities, workshops, meals and ceremonies — all times shown in Africa/Tunis.
          </p>
        </div>
      </section>

      <div className="page-container py-10 lg:py-14">
        {error ? (
          <ErrorState title="Schedule unavailable" message={error} />
        ) : items.length === 0 ? (
          <EmptyState title="Schedule coming soon" description="The event timeline has not been published yet." />
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_320px] lg:items-start">
            <div className="space-y-10">
              {Array.from(groups.entries()).map(([day, dayItems], dayIndex) => (
                <section key={day} style={{ animationDelay: `${dayIndex * 80}ms` }} className="slide-up">
                  <h2 className="flex items-center gap-3 font-display text-2xl font-extrabold text-white">
                    <CalendarDays className="h-5 w-5 text-crimson-400" /> {day}
                  </h2>
                  <ol className="relative mt-4 space-y-3 border-l-2 border-crimson-900/60 pl-6">
                    {dayItems.map((item) => (
                      <li key={item.id} className="window relative p-5">
                        <span className="absolute -left-[31px] top-7 h-3 w-3 bg-crimson-600 ring-4 ring-ink-950" />
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="badge-sys badge-sys-crimson">{SCHEDULE_CATEGORY_LABELS[item.category]}</span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ash-400">
                            <Clock className="h-3.5 w-3.5" /> {timeRange(item)}
                          </span>
                          {item.location && (
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ash-400">
                              <MapPin className="h-3.5 w-3.5" /> {item.location}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-lg font-extrabold text-white">{item.title}</h3>
                        {item.description && <p className="mt-1.5 font-mono text-sm leading-relaxed text-ash-400">{item.description}</p>}
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>

            <div className="lg:sticky lg:top-8">
              <TerminalBlock title="timeline.info" footer="tz: AFRICA/TUNIS">
                <span className="terminal-crimson">$</span> schedule --tz=Africa/Tunis
                {"\n"}
                <span className="terminal-ok">[ok]</span> {items.length} event(s) loaded
                {"\n"}
                <span className="terminal-crimson">[info]</span> grouped by day
                {"\n"}
                <span className="text-ash-500">_</span>
              </TerminalBlock>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
