"use client";

import { useEffect } from "react";

export function ScanOverlay() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const scan = document.createElement("div");
    scan.className = "scan-cursor";
    document.body.appendChild(scan);
    const lines = document.createElement("div");
    lines.className = "scanlines";
    document.body.appendChild(lines);
    return () => {
      scan.remove();
      lines.remove();
    };
  }, []);

  return null;
}
