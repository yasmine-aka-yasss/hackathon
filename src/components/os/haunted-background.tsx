"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, no-var */
import { useEffect, useRef } from "react";

export function HauntedBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const stop = hauntedBackground(canvas);
    return stop;
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

function hauntedBackground(canvas: HTMLCanvasElement) {
  var ctx = canvas.getContext("2d"), S = 4, W = 0, H = 0, drops: any[] = [];
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var glyphs = "01#$%&X?<>";
  function pick() { return glyphs[Math.random() * glyphs.length | 0]; }
  function drop(x: number, y: number) {
    var n = 2 + Math.random() * 7 | 0, chars: string[] = [];
    for (var i = 0; i < n; i++) chars.push(pick());
    return { x: x, y: y, v: 1 + Math.random() * 3, chars: chars, a: .45 + Math.random() * .55 };
  }
  function resize() {
    var w = Math.ceil(canvas.clientWidth / S), h = Math.ceil(canvas.clientHeight / S);
    if (w === W && h === H) return;
    W = canvas.width = w; H = canvas.height = h; drops = [];
    var per = Math.max(1, Math.round(H / 130));
    for (var x = 2; x < W; x += 9) for (var i = 0; i < per; i++) drops.push(drop(x, (i + Math.random()) * H / per));
  }
  function draw(move: boolean) {
    resize(); if (!W || !H) return;
    ctx!.fillStyle = "#0b0507"; ctx!.fillRect(0, 0, W, H);
    ctx!.font = "8px Silkscreen, monospace"; ctx!.textBaseline = "top";
    drops.forEach(function (d, i) {
      d.chars.forEach(function (c: string, k: number) {
        ctx!.fillStyle = "rgba(200,16,27," + d.a * (1 - k / d.chars.length) + ")";
        ctx!.fillText(c, d.x, Math.round(d.y) - k * 9);
      });
      if (!move) return;
      d.y += d.v;
      if (Math.random() < .08) d.chars[Math.random() * d.chars.length | 0] = pick();
      if (d.y - d.chars.length * 9 > H) drops[i] = drop(d.x, -Math.random() * 40);
    });
  }
  function redraw() { draw(false); }
  redraw();
  var timer = setInterval(function () { if (!still.matches && !document.hidden) draw(true); }, 100);
  window.addEventListener("resize", redraw);
  return function stop() { clearInterval(timer); window.removeEventListener("resize", redraw); };
}
