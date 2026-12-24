import { EVENT } from "./config";

const TZ = EVENT.timezone; // Africa/Tunis

/** Server-side clock source for authorization decisions (never client time). */
export function serverNow(): number {
  return Date.now();
}

function tunisParts(date: Date): Record<string, number> {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const out: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") out[p.type] = Number(p.value);
  }
  return out;
}

function wallClockAsUtc(date: Date): number {
  const p = tunisParts(date);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Format an ISO timestamp for display in Africa/Tunis. */
export function formatTunis(
  iso: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  if (!iso) return "TBA";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    ...options,
  }).format(d) + " (Tunis)";
}

/** Convert an ISO timestamp to a value suitable for <input type="datetime-local">. */
export function toTunisInputValue(iso: string | Date | null | undefined): string {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return "";
  const p = tunisParts(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Convert an Africa/Tunis wall-clock datetime-local value to a UTC ISO string. */
export function fromTunisInputValue(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, y, m, d, h, min] = match.map(Number);
  const targetWall = Date.UTC(y, m - 1, d, h, min);
  let instant = targetWall;
  for (let i = 0; i < 3; i++) {
    const offset = wallClockAsUtc(new Date(instant)) - instant;
    instant = targetWall - offset;
  }
  const result = new Date(instant);
  return Number.isNaN(result.getTime()) ? null : result.toISOString();
}

/** Server-clock check — never uses client time for authorization decisions. */
export function isPastDeadline(deadlineIso: string, nowMs: number = Date.now()): boolean {
  const deadline = Date.parse(deadlineIso);
  return Number.isNaN(deadline) || nowMs >= deadline;
}

export function isTopicRevealed(
  settings: { topic_published: boolean; reveal_at: string },
  nowMs: number = Date.now(),
): boolean {
  const reveal = Date.parse(settings.reveal_at);
  return settings.topic_published && !Number.isNaN(reveal) && nowMs >= reveal;
}

export function getCountdownParts(
  targetIso: string | null | undefined,
  nowMs: number = Date.now(),
): { days: number; hours: number; minutes: number; seconds: number; expired: boolean } {
  const target = targetIso ? Date.parse(targetIso) : NaN;
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const diff = Math.max(0, target - nowMs);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1_000),
    expired: diff === 0,
  };
}
