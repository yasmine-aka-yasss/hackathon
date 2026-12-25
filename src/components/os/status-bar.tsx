import type { ReactNode } from "react";

export function StatusBar({
  left,
  right,
  center,
}: {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="statusbar no-select">
      <div className="page-container flex flex-wrap items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-3">{left}</div>
        {center && <div className="hidden sm:block">{center}</div>}
        <div className="flex items-center gap-3">{right}</div>
      </div>
    </div>
  );
}

export function StatusLED({ on = true, label }: { on?: boolean; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`inline-block h-2 w-2 ${on ? "bg-crimson-500 animate-pulse-glow" : "bg-ash-400/40"}`}
      />
      {label && <span>{label}</span>}
    </span>
  );
}
