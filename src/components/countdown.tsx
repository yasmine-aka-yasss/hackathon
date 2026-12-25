"use client";

import { useEffect, useState } from "react";
import { getCountdownParts } from "@/lib/time";

export function Countdown({
  target,
  initialNow = 0,
  label = "TIME REMAINING",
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
    return <p className="font-mono text-xs text-ash-400">{label}: TO BE ANNOUNCED</p>;
  }

  const parts = getCountdownParts(target, now || initialNow);

  return (
    <div>
      <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.2em] text-crimson-400 uppercase">
        {label}
      </p>
      {parts.expired ? (
        <p className="font-mono text-sm font-bold text-ash-300">THE COUNTDOWN HAS ENDED.</p>
      ) : (
        <div className="flex flex-wrap gap-2 sm:gap-3" aria-live="off">
          {[
            { value: parts.days, unit: "DAYS" },
            { value: parts.hours, unit: "HRS" },
            { value: parts.minutes, unit: "MIN" },
            { value: parts.seconds, unit: "SEC" },
          ].map((item) => (
            <div
              key={item.unit}
              className={`window-sunken text-center ${compact ? "min-w-[58px] px-2 py-1.5" : "min-w-[76px] px-3 py-2.5"}`}
            >
              <div className={`font-mono font-bold text-white ${compact ? "text-xl" : "text-2xl sm:text-3xl"}`}>
                {String(item.value).padStart(2, "0")}
              </div>
              <div className="mt-0.5 font-mono text-[9px] tracking-widest text-ash-400">{item.unit}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
