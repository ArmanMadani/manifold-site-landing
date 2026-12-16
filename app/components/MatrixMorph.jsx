"use client";

import { Axes, seg, useLoop } from "./plot";

// A small PCA story on a loop:
//   1. the 2×2 covariance matrix Σ = [4 1; 1 2]
//   2. its first column drawn as a vector on a pair of axes
//   3. more vectors: samples drawn from Σ
//   4. the shafts fall away, leaving a scatter plot with its covariance ellipse
//   5. Σ's eigenvectors drawn along the ellipse's axes
// Σ leans mostly sideways (principal axis ≈ 22.5°), so the cloud fills the
// wide plot. Coordinates: viewBox centered on the origin, S px per unit, y up.

const [SA, SB, SC] = [4, 1, 2]; // Σ = [SA SB; SB SC]
const S = 15.5;
const CYCLE = 12500;
const REST = 10400; // eigenvector scene: the reduced-motion still

// Deterministic samples from N(0, Σ) via its Cholesky factor
function samples(n) {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const l11 = Math.sqrt(SA);
  const l21 = SB / l11;
  const l22 = Math.sqrt(SC - l21 * l21);
  const out = [[SA, SB]]; // the matrix's first column comes first
  while (out.length < n) {
    const r = Math.sqrt(-2 * Math.log(rnd() || 1e-9));
    const a = 2 * Math.PI * rnd();
    const z1 = r * Math.cos(a);
    const z2 = r * Math.sin(a);
    // keep within ~2.3σ so the cloud stays inside the plot
    if (Math.hypot(z1, z2) < 2.3) out.push([l11 * z1, l21 * z1 + l22 * z2]);
  }
  return out;
}
const POINTS = samples(22).map(([x, y]) => [x * S, -y * S]);

// Eigen-decomposition of Σ; eigenvectors scaled to the 2σ ellipse (2√λ)
const MID = (SA + SC) / 2;
const RAD = Math.hypot((SA - SC) / 2, SB);
const L1 = MID + RAD;
const L2 = MID - RAD;
const PHI = Math.atan2(L1 - SA, SB); // principal direction (math angle)
const R1 = 2 * Math.sqrt(L1) * S;
const R2 = 2 * Math.sqrt(L2) * S;
const [CO, SI] = [Math.cos(PHI), Math.sin(PHI)];
const E1 = [R1 * CO, -R1 * SI]; // in SVG coordinates (y down)
const E2 = [R2 * SI, R2 * CO];
const DEG = (-PHI * 180) / Math.PI;
const ELLIPSE = `M${-E1[0]},${-E1[1]} A${R1},${R2} ${DEG} 1 1 ${E1[0]},${E1[1]} A${R1},${R2} ${DEG} 1 1 ${-E1[0]},${-E1[1]}`;

function Arrow({ to, len, opacity, className }) {
  const [x, y] = [to[0] * len, to[1] * len];
  const ang = Math.atan2(y, x);
  const h = 4;
  const p = (da) => `${x - h * Math.cos(ang + da)},${y - h * Math.sin(ang + da)}`;
  return (
    <g className={className} opacity={opacity}>
      <line x1="0" y1="0" x2={x} y2={y} />
      {len > 0.15 && <polyline points={`${p(0.5)} ${x},${y} ${p(-0.5)}`} />}
    </g>
  );
}

const vecLen = (t, i) =>
  i === 0 ? seg(t, 2500, 3200) : seg(t, 3800 + i * 45, 4500 + i * 45);

export default function MatrixMorph({ className = "" }) {
  const t = useLoop(CYCLE, REST);

  // The scene clears while the matrix returns: its brackets fade in close
  // together and spread out, then the numbers appear. The loop starts on the
  // full matrix, so something is always on screen.
  const out = 1 - seg(t, 10900, 11700);
  const returning = t >= 11000;
  const brackets = returning ? seg(t, 11000, 11500) : 1 - seg(t, 2000, 2600);
  const spread = returning ? seg(t, 11100, 12100) : 1;
  const numbers = returning ? seg(t, 11900, 12450) : 1 - seg(t, 2000, 2600);
  const axes = seg(t, 2200, 2900) * out;
  const shafts = 1 - seg(t, 5900, 6600);
  const firstHead = seg(t, 2900, 3200) * (1 - seg(t, 3800, 4200));
  const ellipse = seg(t, 6300, 7400);
  const dim = seg(t, 8400, 9100); // 0 → 1: dots shift to a lighter gray
  const eig1 = seg(t, 8500, 9300);
  const eig2 = seg(t, 8850, 9650);

  return (
    <svg
      className={`plot ${className}`}
      viewBox="-80 -50 160 100"
      role="img"
      aria-label="A covariance matrix becoming a scatter plot and its eigenvectors"
    >
      <g opacity={brackets} transform={`scale(${0.9 + 0.1 * brackets})`}>
        {/* brackets sit ±44 apart; returning, they spread out from ±8 */}
        <path d={`M${-8 - 36 * spread},-36 h-9 v72 h9`} />
        <path d={`M${8 + 36 * spread},-36 h9 v72 h-9`} />
        <g opacity={numbers}>
          <text className="plot__num" x="-22" y="-5">{SA}</text>
          <text className="plot__num" x="22" y="-5">{SB}</text>
          <text className="plot__num" x="-22" y="29">{SB}</text>
          <text className="plot__num" x="22" y="29">{SC}</text>
        </g>
      </g>

      <Axes ox={0} oy={0} left={-78} right={78} top={-48} bottom={48} grow={axes} opacity={axes} />

      {/* Fades apply per layer, never per mark, so overlapping marks never
          stack translucently */}
      <path
        className="plot__line"
        d={ELLIPSE}
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - ellipse}
        opacity={ellipse > 0 ? out : 0}
      />

      <g opacity={shafts * out}>
        {POINTS.map(([px, py], i) => {
          const len = vecLen(t, i);
          return len > 0 ? (
            <line key={i} className="plot__line" x1="0" y1="0" x2={px * len} y2={py * len} />
          ) : null;
        })}
      </g>

      {/* Dots grow in, and dim by shifting to a lighter gray */}
      <g opacity={out} style={{ "--dim": `${Math.round(dim * 100)}%` }}>
        {POINTS.map(([px, py], i) => {
          const len = vecLen(t, i);
          const r = 2.2 * (i === 0 ? seg(t, 3800, 4200) : len);
          return r > 0.05 ? (
            <circle key={i} className="plot__dot plot__dot--dims" cx={px * len} cy={py * len} r={r} />
          ) : null;
        })}
      </g>

      <Arrow
        className="plot__line"
        to={POINTS[0]}
        len={seg(t, 2500, 3200)}
        opacity={firstHead}
      />
      <Arrow className="plot__line plot__bold" to={E1} len={eig1} opacity={eig1 > 0 ? out : 0} />
      <Arrow className="plot__line" to={E2} len={eig2} opacity={eig2 > 0 ? out : 0} />
    </svg>
  );
}
