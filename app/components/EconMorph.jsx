"use client";

import { Axes, clamp01, lerp, seg, useLoop } from "./plot";

// An economics story on a loop, on graph paper (first quadrant):
//   1. an empty plane with one dot
//   2. dots fill in left to right; the outcome jumps at a cutoff
//   3. a regression line fitted on each side: a regression discontinuity
//   4. that fades and a production possibilities frontier draws in
//   5. a dot descends the frontier, overshoots, and settles near its middle
//   6. the dot travels back to where the first dot sat, and the loop restarts
// viewBox is 160 × 100, y down; the origin sits at (O[0], O[1]).

const O = [20, 90];
const CUT = 88; // the discontinuity's cutoff, in viewBox x
const JUMP = 30;
const CYCLE = 13500;
const REST = 10500; // the settled dot on the frontier: the reduced-motion still

const rand = (n) => {
  const x = Math.sin(n * 57.31) * 43758.5453;
  return x - Math.floor(x);
};

// Outcome rises with the running variable and jumps at the cutoff
const level = (x) => 74 - 0.17 * (x - O[0]) - (x >= CUT ? JUMP : 0);
const POINTS = Array.from({ length: 16 }, (_, i) => {
  const x = 28 + i * 8 + (rand(i + 1) - 0.5) * 3;
  return [x, level(x) + (rand(i + 40) - 0.5) * 8];
});

// Least-squares line through a set of points, drawn across [x0, x1]
function fit(pts, x0, x1) {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  const b =
    pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) /
    pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  return [x0, my + b * (x0 - mx), x1, my + b * (x1 - mx)];
}
const LEFT = fit(POINTS.filter((p) => p[0] < CUT), 24, CUT);
const RIGHT = fit(POINTS.filter((p) => p[0] >= CUT), CUT, 152);

// Frontier: a quarter ellipse bowed away from the origin
const A = 120;
const B = 72;
const onFrontier = (th) => [O[0] + A * Math.sin(th), O[1] - B * Math.cos(th)];
const FRONTIER = `M${O[0]},${O[1] - B} A${A},${B} 0 0 1 ${O[0] + A},${O[1]}`;
const TARGET = Math.PI / 4;

// Damped approach from the top of the curve: overshoots the target once
const descend = (u) =>
  TARGET * (1 - Math.exp(-2 * u) * Math.cos(2 * Math.PI * u) * Math.pow(1 - u, 0.3));

export default function EconMorph({ className = "" }) {
  const t = useLoop(CYCLE, REST);

  const scatter = 1 - seg(t, 5600, 6400);
  const lineL = seg(t, 3300, 4000);
  const lineR = seg(t, 3700, 4400);
  const frontier = seg(t, 6200, 7300) * (1 - seg(t, 11000, 11800));

  // The traveling dot: first scatter point → frontier → back again
  const [fx, fy] = POINTS[0];
  let dot = null;
  if (t >= 7200 && t < 9900) {
    dot = onFrontier(descend(clamp01((t - 7200) / 2700)));
  } else if (t >= 9900 && t < 11200) {
    dot = onFrontier(TARGET);
  } else if (t >= 11200) {
    const [cx, cy] = onFrontier(TARGET);
    const k = seg(t, 11200, 12600);
    // a slight arc on the way home
    dot = [lerp(cx, fx, k), lerp(cy, fy, k) - Math.sin(Math.PI * k) * 10];
  }
  const dotOpacity = t >= 7200 && t < 7500 ? seg(t, 7200, 7500) : 1;
  // shrinks to the scatter dots' size on the way home, so the loop is seamless
  const dotR = lerp(4, 3, seg(t, 11200, 12600));

  return (
    <svg
      className={`plot ${className}`}
      viewBox="0 0 160 100"
      role="img"
      aria-label="A regression discontinuity becoming a production possibilities frontier"
    >
      <Axes ox={O[0]} oy={O[1]} left={O[0]} right={154} top={4} bottom={O[1]} />

      <g opacity={scatter}>
        <line
          className="plot__line plot__cut"
          x1={CUT}
          y1="6"
          x2={CUT}
          y2={O[1]}
          opacity={seg(t, 3000, 3400)}
        />
        {POINTS.map(([x, y], i) => {
          // the first dot is always there at the start of the loop; the rest
          // grow in (no per-dot fades, so nothing stacks translucently)
          const k = i === 0 ? 1 : seg(t, 500 + i * 170, 800 + i * 170);
          return (
            <circle
              key={i}
              className="plot__dot"
              cx={x}
              cy={y}
              r={3 * k}
              opacity={i === 0 && dot ? 0 : 1}
            />
          );
        })}
        <line
          className="plot__line plot__bold"
          x1={LEFT[0]}
          y1={LEFT[1]}
          x2={lerp(LEFT[0], LEFT[2], lineL)}
          y2={lerp(LEFT[1], LEFT[3], lineL)}
          opacity={lineL > 0 ? 1 : 0}
        />
        <line
          className="plot__line plot__bold"
          x1={RIGHT[0]}
          y1={RIGHT[1]}
          x2={lerp(RIGHT[0], RIGHT[2], lineR)}
          y2={lerp(RIGHT[1], RIGHT[3], lineR)}
          opacity={lineR > 0 ? 1 : 0}
        />
      </g>

      <path
        className="plot__line plot__bold"
        d={FRONTIER}
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - seg(t, 6200, 7300)}
        opacity={frontier}
      />

      {dot && (
        <circle className="plot__dot" cx={dot[0]} cy={dot[1]} r={dotR} opacity={dotOpacity} />
      )}
    </svg>
  );
}
