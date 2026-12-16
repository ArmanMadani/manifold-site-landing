"use client";

import { useEffect, useState } from "react";

// Shared pieces for the footer's small animated plots.

export const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
// Eased 0→1 progress of t through [a, b]
export const seg = (t, a, b) => ease(clamp01((t - a) / (b - a)));
export const lerp = (a, b, k) => a + (b - a) * k;

// All footer animations share one clock and one cycle length (the bridge's,
// the slowest), so they begin and finish each loop together. Each component
// keeps its own timeline in its own units, stretched onto the shared cycle.
export const CYCLE = 18900;
let start = null;
export const loopStart = () => (start ??= performance.now());

// Local time within a component's `own`-ms timeline, driven by rAF. The
// server render is t = 0; with reduced motion it parks at `rest`.
export function useLoop(own, rest) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setT(rest);
      return;
    }
    const s = loopStart();
    let raf;
    const frame = (now) => {
      setT((((now - s) % CYCLE) * own) / CYCLE);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [own, rest]);
  return t;
}

// Plain axes through (ox, oy), drawn out from there by `grow` (0–1) to the
// given extents (viewBox units).
export function Axes({ ox, oy, left, right, top, bottom, grow = 1, opacity = 1 }) {
  return (
    <g className="plot__axes" opacity={opacity}>
      <line x1={lerp(ox, left, grow)} y1={oy} x2={lerp(ox, right, grow)} y2={oy} />
      <line x1={ox} y1={lerp(oy, top, grow)} x2={ox} y2={lerp(oy, bottom, grow)} />
    </g>
  );
}
