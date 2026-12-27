import { fromTunisInputValue } from "@/lib/time";

export function parseTunisInput(value: string): number | null {
  const iso = fromTunisInputValue(value);
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : t;
}

export function isPast(ms: number, nowMs: number = Date.now()): boolean {
  return ms < nowMs;
}

export function validateFuture(iso: string | null | undefined, nowMs: number = Date.now()): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "Invalid date/time.";
  if (t < nowMs) return "Date/time cannot be in the past.";
  return null;
}

export function validateRange(startIso: string, endIso: string): string | null {
  const s = Date.parse(startIso);
  const e = Date.parse(endIso);
  if (Number.isNaN(s) || Number.isNaN(e)) return "Invalid date/time.";
  if (e <= s) return "End time must be strictly after start time.";
  return null;
}
