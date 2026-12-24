import { CalendarDays, Clock, MapPin } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/state-cards";
import { getSchedule } from "@/lib/data/content";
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
    <div className="space-y-8">
      <div>
        <span className="badge-crimson">Event timeline</span>
        <h1 className="page-title mt-4">Schedule</h1>
        <p className="page-subtitle">
          Activities, workshops, breaks and ceremonies — all times shown in Africa/Tunis.
        </p>
      </div>

      {error ? (
        <ErrorState title="Schedule unavailable" message={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Schedule coming soon" description="The event timeline has not been published yet." />
      ) : (
        <div className="space-y-8">
          {Array.from(groups.entries()).map(([day, dayItems]) => (
            <section key={day}>
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <CalendarDays className="h-5 w-5 text-crimson-400" /> {day}
              </h2>
              <ol className="mt-4 space-y-3 border-l border-crimson-900/70 pl-5">
                {dayItems.map((item) => (
                  <li key={item.id} className="surface relative p-5">
                    <span className="absolute -left-[27px] top-7 h-3 w-3 rounded-full bg-crimson-600 ring-4 ring-ink-950" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge-crimson capitalize">{item.category}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-ash-400">
                        <Clock className="h-3.5 w-3.5" /> {timeRange(item)}
                      </span>
                      {item.location && (
                        <span className="inline-flex items-center gap-1 text-xs text-ash-400">
                          <MapPin className="h-3.5 w-3.5" /> {item.location}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-semibold text-white">{item.title}</h3>
                    {item.description && <p className="mt-1 text-sm text-ash-400">{item.description}</p>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
