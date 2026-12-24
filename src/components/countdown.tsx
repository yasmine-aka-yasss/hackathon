"use client";

import { useEffect, useState } from "react";
import { getCountdownParts } from "@/lib/time";

export function Countdown({
  target,
  initialNow = 0,
  label = "Time remaining",
  compact = false,
}: {
  target: string | null | undefined;
  initialNow?: number;
  label?: string;
  compact?: boolean;
}) {
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!target) {
    return <p className="text-sm text-ash-400">{label}: to be announced</p>;
  }

  const parts = getCountdownParts(target, now || initialNow);

  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-crimson-400">{label}</p>
      {parts.expired ? (
        <p className="text-sm font-medium text-ash-300">The countdown has ended.</p>
      ) : (
        <div className="flex flex-wrap gap-2 sm:gap-3" aria-live="off">
          {[
            { value: parts.days, unit: "Days" },
            { value: parts.hours, unit: "Hours" },
            { value: parts.minutes, unit: "Mins" },
            { value: parts.seconds, unit: "Secs" },
          ].map((item) => (
            <div
              key={item.unit}
              className={`rounded-xl border border-ink-700 bg-ink-950/80 text-center ${
                compact ? "min-w-[58px] px-2 py-2" : "min-w-[76px] px-3 py-3"
              }`}
            >
              <div className={`font-mono font-bold text-white ${compact ? "text-xl" : "text-2xl sm:text-3xl"}`}>
                {String(item.value).padStart(2, "0")}
              </div>
              <div className="mt-0.5 text-[10px] uppercase tracking-widest text-ash-400">{item.unit}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
