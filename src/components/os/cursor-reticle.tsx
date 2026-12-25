"use client";

import { useEffect, useState } from "react";

export function CursorReticle() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[95] hidden md:block"
      style={{ left: pos.x, top: pos.y, transform: "translate(-50%, -50%)" }}
    >
      <div className="relative h-5 w-5">
        <span className="absolute inset-0 rounded-full border border-crimson-400/60" />
        <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 bg-crimson-400" />
        <span className="absolute -left-1.5 top-1/2 h-2 w-1.5 -translate-y-1/2 bg-crimson-400/70" />
        <span className="absolute -right-1.5 top-1/2 h-2 w-1.5 -translate-y-1/2 bg-crimson-400/70" />
      </div>
    </div>
  );
}
