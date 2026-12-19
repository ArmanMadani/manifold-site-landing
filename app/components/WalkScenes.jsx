"use client";

import { useEffect, useRef } from "react";

// The walkthrough's visuals: one scene per step on a fixed 480×384 stage that
// scales to fit its panel. Each scene takes t, 0 to 1, its step's progress as
// the page scrolls, and draws itself in along it (after the old Manifold Labs
// process animation: frosted cards, mono labels, lines drawing in).

export const W = 480;
export const H = 384;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
// in from an offset as v goes 0 → 1
const enter = (v, dx = 0, dy = 0) => ({
  opacity: v,
  transform: `translate(${((1 - v) * dx).toFixed(1)}px, ${((1 - v) * dy).toFixed(1)}px)`,
  visibility: v <= 0 ? "hidden" : undefined,
});

// Deterministic noise, so server and client draw the same scene
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function Stage({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const fit = () => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--s", Math.min((r.width - 24) / W, (r.height - 24) / H).toFixed(4));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);
  return (
    <div className="sc-box" ref={ref}>
      <div className="sc-stage">{children}</div>
    </div>
  );
}

const Hl = ({ v, children }) => (
  <span className={`hl${v > 0.9 ? " lit" : ""}`} style={{ "--h": v.toFixed(3) }}>
    {children}
  </span>
);

/* ---------- 1. Unify and contextualize: four records become one user ---------- */
const SOURCES = [
  {
    x: 12, y: 12, chip: [12, 12], k: ["Product events", "Segment"],
    rows: [["user_id", "u_48213", "hl"], ["sessions_30d", "3", "neg"], ["last_seen", "9 days ago"]],
  },
  {
    x: 298, y: 12, chip: [364, 12], k: ["CRM", "Salesforce"],
    rows: [["contact", "Dana Ruiz", "hl"], ["plan", "Annual · Pro"], ["renews", "Mar 2027"]],
  },
  {
    x: 12, y: 276, chip: [12, 346], k: ["Billing", "Stripe"],
    rows: [["customer", "cus_9fK2", "hl"], ["mrr", "$1,240"], ["failed_pay", "1", "neg"]],
  },
  {
    x: 298, y: 276, chip: [364, 346], k: ["Support", "Zendesk"],
    quote: true,
  },
];
const CHIPS = ["Segment", "Salesforce", "Stripe", "Zendesk"];
const EMBED = (() => {
  const r = rng(7);
  return Array.from({ length: 28 }, () => 0.25 + 0.75 * r());
})();

function Unify({ t }) {
  const m = seg(t, 0.32, 0.58);
  const gone = seg(t, 0.42, 0.6);
  const card = seg(t, 0.5, 0.72);
  return (
    <div className="scene">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <g fill="none" stroke="var(--sc-accent)" strokeWidth="1.1">
          {["M116 26 L150 70", "M364 26 L330 70", "M116 359 L150 316", "M364 359 L330 316"].map((d) => (
            <path key={d} className="draw" pathLength="1" d={d} style={{ strokeDashoffset: 1 - seg(t, 0.56, 0.72) }} />
          ))}
        </g>
      </svg>

      {CHIPS.map((c, i) => (
        <div
          key={c}
          className="sc-chip"
          style={{ left: SOURCES[i].chip[0], top: SOURCES[i].chip[1], opacity: seg(t, 0.5, 0.62) }}
        >
          <i />
          {c}
        </div>
      ))}

      <div className="sc-card sc-entity" style={{ left: 95, top: 58, width: 290, ...enter(card, 0, 12) }}>
        <div className="sc-top">
          <span>USER · u_48213</span>
          <span className="sc-pill accent">embedded</span>
        </div>
        <div className="sc-name">Dana Ruiz · Pro annual</div>
        <div className="sc-embed" aria-hidden="true">
          {EMBED.map((v, i) => (
            <i key={i} style={{ opacity: (v * seg(t, 0.62 + i * 0.006, 0.7 + i * 0.006)).toFixed(3) }} />
          ))}
        </div>
        {[
          ["usage_trend", "−41%", "neg", "vs. prior 30 days"],
          ["seat_util", "72%", "", "18 of 25 seats"],
          ["payments", "1 failed", "neg", "declined Sep 2"],
        ].map(([f, v, c, p], i) => (
          <div key={f} className="sc-field" style={enter(seg(t, 0.7 + i * 0.06, 0.8 + i * 0.06), -6)}>
            <span className="f">{f}</span>
            <span className={`v ${c}`}>{v}</span>
            <span className="p">{p}</span>
          </div>
        ))}
        <div className="sc-foot" style={{ opacity: seg(t, 0.9, 1) }}>
          4 sources resolved · 128-d embedding
        </div>
      </div>

      {SOURCES.map((s, i) => {
        const dx = s.chip[0] + 52 - (s.x + 85);
        const dy = s.chip[1] + 13 - (s.y + 48);
        return (
          <div
            key={s.k[0]}
            className="sc-card sc-src"
            style={{
              left: s.x,
              top: s.y,
              width: 170,
              height: 96,
              transform: `translate(${dx * m}px, ${dy * m}px) scale(${1 - 0.6 * m})`,
              opacity: (1 - gone) * seg(t, 0, 0.08 + i * 0.02),
              visibility: gone >= 1 ? "hidden" : undefined,
            }}
          >
            <div className="sc-k">
              <span>{s.k[0]}</span>
              <span>{s.k[1]}</span>
            </div>
            {s.quote ? (
              <div className="sc-quote">
                #8812 from <Hl v={seg(t, 0.1 + i * 0.02, 0.2 + i * 0.02)}>dana@northwind</Hl>: “Exports keep timing
                out for our team.”
              </div>
            ) : (
              <div className="sc-rows">
                {s.rows.map(([lab, val, c]) => (
                  <div key={lab}>
                    <span className="lab">{lab}</span>
                    {c === "hl" ? (
                      <Hl v={seg(t, 0.1 + i * 0.02, 0.2 + i * 0.02)}>{val}</Hl>
                    ) : (
                      <span className={c}>{val}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- 2. Auto-segment and score: users cluster, segments get scores ---------- */
const CLUSTERS = [
  { x: 82, y: 118, c: "var(--sc-ok)", label: "Power users" },
  { x: 212, y: 112, c: "var(--sc-accent)", label: "Expansion ready" },
  { x: 140, y: 280, c: "var(--sc-neg)", label: "Churn risk" },
];
const DOTS = (() => {
  const r = rng(42);
  const dots = [];
  for (let i = 0; i < 57; i++) {
    const k = i % 3;
    const a = r() * Math.PI * 2;
    const d = 8 + r() * 30;
    dots.push({
      sx: 24 + r() * 256,
      sy: 36 + r() * 324,
      tx: CLUSTERS[k].x + Math.cos(a) * d * 1.25,
      ty: CLUSTERS[k].y + Math.sin(a) * d,
      k,
    });
  }
  return dots;
})();
const ANOMALY = { sx: 70, sy: 330, tx: 258, ty: 330 };

const SEGMENTS = [
  { name: "Churn risk", n: "1,284 users", score: 0.71, c: "var(--sc-neg)", note: "usage ↓41% · failed payments" },
  { name: "Expansion ready", n: "642 users", score: 0.64, c: "var(--sc-accent)", note: "seat use over 90%" },
  { name: "Anomaly", n: "1 account", c: "var(--sc-neg)", note: "API errors 6× baseline", flag: true },
];

function Segment({ t }) {
  const m = seg(t, 0.15, 0.55);
  const colored = t > 0.42;
  return (
    <div className="scene">
      <div className="sc-plot" style={{ opacity: seg(t, 0, 0.1) }}>
        <span className="sc-k">
          <span>User graph · 2-d projection</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {DOTS.map((d, i) => (
          <circle
            key={i}
            r="3.2"
            cx={d.sx + (d.tx - d.sx) * m}
            cy={d.sy + (d.ty - d.sy) * m}
            className="sc-dot"
            style={{
              fill: colored ? CLUSTERS[d.k].c : "var(--sc-muted)",
              opacity: seg(t, (i % 10) * 0.008, 0.1 + (i % 10) * 0.008),
            }}
          />
        ))}
        <circle
          r="3.6"
          cx={ANOMALY.sx + (ANOMALY.tx - ANOMALY.sx) * m}
          cy={ANOMALY.sy + (ANOMALY.ty - ANOMALY.sy) * m}
          className="sc-dot"
          style={{ fill: colored ? "#fff" : "var(--sc-muted)", opacity: seg(t, 0, 0.1) }}
        />
        <circle
          r="12"
          cx={ANOMALY.tx}
          cy={ANOMALY.ty}
          className={`sc-ring${t > 0.7 ? " on" : ""}`}
          fill="none"
          stroke="#fff"
        />
      </svg>
      {CLUSTERS.map((c, i) => (
        <div
          key={c.label}
          className="sc-label"
          style={{ left: c.x, top: c.y + (i === 2 ? 52 : -66), opacity: seg(t, 0.55 + i * 0.04, 0.68 + i * 0.04) }}
        >
          {c.label}
        </div>
      ))}

      {SEGMENTS.map((s, i) => (
        <div
          key={s.name}
          className="sc-card sc-seg"
          style={{ left: 302, top: 12 + i * 122, width: 166, ...enter(seg(t, 0.55 + i * 0.1, 0.7 + i * 0.1), 14) }}
        >
          <div className="sc-k">
            <span>Segment</span>
            <span>{s.n}</span>
          </div>
          <div className="sc-tt">
            <i style={{ background: s.c }} />
            {s.name}
          </div>
          {s.flag ? (
            <span className="sc-pill neg">flagged</span>
          ) : (
            <div className="sc-score">
              <span className="sc-bar">
                <span style={{ width: `${s.score * 100 * seg(t, 0.62 + i * 0.1, 0.82 + i * 0.1)}%`, background: s.c }} />
              </span>
              <span className="v">{s.score.toFixed(2)}</span>
            </div>
          )}
          <div className="sc-dd">{s.note}</div>
        </div>
      ))}
    </div>
  );
}

/* ---------- 3. Autonomous campaigns: an agent drafts one, inside guardrails ---------- */
const VARIANTS = [
  ["A", "“Your exports are fixed. Here’s what’s new.”"],
  ["B", "“Get your team back on track in 15 minutes.”"],
  ["C", "“Dana, a quick check-in from your CSM.”"],
];
const HOURS = [0.2, 0.25, 0.4, 0.62, 0.95, 0.78, 0.55, 0.42, 0.48, 0.36, 0.3, 0.22];

function Campaign({ t }) {
  const ready = t > 0.8;
  const budget = seg(t, 0.62, 0.88);
  return (
    <div className="scene">
      <div className="sc-card sc-camp" style={{ left: 12, top: 12, width: 236, height: 360, ...enter(seg(t, 0, 0.14), 0, 10) }}>
        <div className="sc-top">
          <span>CAMPAIGN · DRAFT</span>
          <span className={`sc-pill ${ready ? "ok" : "accent"}`}>{ready ? "ready" : "drafting"}</span>
        </div>
        <div className="sc-name small">Win-back: churn risk</div>
        <div className="sc-rows wide">
          {[
            ["audience", "Churn risk · 1,284"],
            ["channel", "Email + in-app"],
            ["send_time", "Tue 9:40 local"],
            ["offer", "1:1 onboarding"],
          ].map(([lab, val], i) => (
            <div key={lab} style={enter(seg(t, 0.12 + i * 0.07, 0.22 + i * 0.07), -6)}>
              <span className="lab">{lab}</span>
              <span>{val}</span>
            </div>
          ))}
        </div>
        <div className="sc-guard" style={{ opacity: seg(t, 0.55, 0.65) }}>
          <div className="sc-k">
            <span>Guardrails</span>
          </div>
          <div className="sc-meter">
            <div>
              <span className="lab">budget</span>
              <span>${Math.round(3180 * budget).toLocaleString("en-US")} / $5,000</span>
            </div>
            <span className="sc-bar">
              <span style={{ width: `${63.6 * budget}%`, background: "var(--sc-ok)" }} />
            </span>
          </div>
          <div className="sc-meter">
            <div>
              <span className="lab">cac</span>
              <span>${Math.round(31 * budget)} · target ≤ $40</span>
            </div>
            <span className="sc-bar">
              <span style={{ width: `${77.5 * budget}%`, background: "var(--sc-ok)" }} />
            </span>
          </div>
        </div>
      </div>

      {VARIANTS.map(([v, copy], i) => (
        <div
          key={v}
          className="sc-card sc-var"
          style={{ left: 262, top: 12 + i * 84, width: 206, ...enter(seg(t, 0.3 + i * 0.08, 0.42 + i * 0.08), 14) }}
        >
          <div className="sc-k">
            <span>Variant {v}</span>
            <span>{i === 2 ? "personal" : "subject"}</span>
          </div>
          <div className="sc-copy">{copy}</div>
        </div>
      ))}

      <div className="sc-card sc-hours" style={{ left: 262, top: 266, width: 206, ...enter(seg(t, 0.5, 0.62), 14) }}>
        <div className="sc-k">
          <span>Send time</span>
          <span>opens by hour</span>
        </div>
        <div className="sc-hist">
          {HOURS.map((h, i) => (
            <i
              key={i}
              className={i === 4 ? "on" : undefined}
              style={{ height: `${h * 100 * seg(t, 0.55 + i * 0.012, 0.68 + i * 0.012)}%` }}
            />
          ))}
        </div>
        <div className="sc-axis">
          <span>6a</span>
          <span>12p</span>
          <span>6p</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- 4. Experiment, analyze, learn: a bandit shifts traffic to the winner ---------- */
const DAYS = 14;
const SERIES = (() => {
  const r = rng(11);
  const mk = (a, b) => Array.from({ length: DAYS }, (_, i) => a + ((b - a) * i) / (DAYS - 1) + (r() - 0.5) * 0.25);
  return [
    { k: "A", c: "var(--sc-muted)", v: mk(3.1, 3.3) },
    { k: "B", c: "var(--sc-accent)", v: mk(3.0, 3.95) },
    { k: "C", c: "var(--sc-ok)", v: mk(3.2, 2.85) },
  ];
})();
// traffic share per day for A, B, C
const SHARE = Array.from({ length: DAYS }, (_, i) => {
  const f = i / (DAYS - 1);
  const b = 0.33 + 0.45 * f;
  const c = 0.34 - 0.24 * f;
  return [1 - b - c, b, c];
});
const CH = { x: 46, y: 40, w: 396, h: 150, lo: 2.6, hi: 4.2 };
const px = (i) => CH.x + (CH.w * i) / (DAYS - 1);
const py = (v) => CH.y + CH.h * (1 - (v - CH.lo) / (CH.hi - CH.lo));

function Experiment({ t }) {
  const draw = seg(t, 0.12, 0.6);
  return (
    <div className="scene">
      <div className="sc-card sc-chart" style={{ left: 12, top: 12, width: 456, height: 220, ...enter(seg(t, 0, 0.12), 0, 10) }}>
        <div className="sc-k">
          <span>Experiment · win-back</span>
          <span>contextual bandit</span>
        </div>
        <svg viewBox="0 0 456 220" aria-hidden="true">
          {[3, 3.5, 4].map((v) => (
            <g key={v}>
              <line x1={CH.x} x2={CH.x + CH.w} y1={py(v)} y2={py(v)} className="sc-grid" />
              <text x={14} y={py(v) + 3} className="sc-tick">
                {v.toFixed(1)}%
              </text>
            </g>
          ))}
          {SERIES.map((s) => (
            <path
              key={s.k}
              d={s.v.map((v, i) => `${i ? "L" : "M"}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(" ")}
              pathLength="1"
              className="draw"
              fill="none"
              stroke={s.c}
              strokeWidth={s.k === "B" ? 2 : 1.4}
              style={{ strokeDashoffset: 1 - draw }}
            />
          ))}
        </svg>
        <div className="sc-legend" style={{ opacity: seg(t, 0.1, 0.2) }}>
          {SERIES.map((s) => (
            <span key={s.k}>
              <i style={{ background: s.c }} />
              Variant {s.k}
            </span>
          ))}
          <span className="lab">conversion · 14 days</span>
        </div>
      </div>

      <div className="sc-card sc-alloc" style={{ left: 12, top: 244, width: 290, height: 128, ...enter(seg(t, 0.15, 0.27), 0, 10) }}>
        <div className="sc-k">
          <span>Traffic allocation</span>
          <span>shifts to the winner</span>
        </div>
        <div className="sc-cols">
          {SHARE.map((sh, i) => (
            <span key={i} style={{ opacity: seg(t, 0.2 + i * 0.03, 0.26 + i * 0.03) }}>
              <i style={{ flexGrow: sh[2], background: "var(--sc-ok)" }} />
              <i style={{ flexGrow: sh[1], background: "var(--sc-accent)" }} />
              <i style={{ flexGrow: sh[0], background: "var(--sc-muted)" }} />
            </span>
          ))}
        </div>
      </div>

      <div className="sc-card sc-result" style={{ left: 314, top: 244, width: 154, height: 128, ...enter(seg(t, 0.62, 0.74), 14) }}>
        <div className="sc-k">
          <span>Winner</span>
          <span>B</span>
        </div>
        <div className="sc-big">+18%</div>
        <div className="sc-dd">conversion vs. control · 97% chance best</div>
        <div className="sc-next" style={{ opacity: seg(t, 0.82, 0.94) }}>
          ↻ Next: test send time on B
        </div>
      </div>
    </div>
  );
}

/* ---------- 5. Always in control: autonomy, limits, approvals ---------- */
const MODES = ["Suggest", "Approve", "Autonomous"];
const QUEUE = [
  { name: "Win-back · churn risk", from: ["Awaiting approval", "accent"], to: ["Approved", "ok"], at: 0.7 },
  { name: "Seat expansion offer", from: ["Running", "ok"], note: "within limits" },
  { name: "Re-engage dormant", from: ["Running", "ok"], to: ["Paused · CAC $46", "neg"], at: 0.5 },
];

function Control({ t }) {
  const slide = seg(t, 0.12, 0.34);
  return (
    <div className="scene">
      <div className="sc-card sc-policy" style={{ left: 12, top: 12, width: 220, height: 360, ...enter(seg(t, 0, 0.12), 0, 10) }}>
        <div className="sc-top">
          <span>POLICY</span>
          <span>lifecycle team</span>
        </div>
        <div className="sc-name small">Agent autonomy</div>
        <div className="sc-modes">
          <span className="sc-thumb" style={{ transform: `translateX(${slide * 100}%)` }} />
          {MODES.map((m, i) => (
            <span key={m} className={(slide > 0.5 ? 1 : 0) === i ? "on" : undefined}>
              {m}
            </span>
          ))}
        </div>
        <div className="sc-rows wide">
          {[
            ["max_cac", "$40"],
            ["daily_budget", "$1,500"],
            ["quiet_hours", "9pm–8am"],
            ["approver", "Lifecycle lead"],
          ].map(([lab, val], i) => (
            <div key={lab} style={enter(seg(t, 0.2 + i * 0.06, 0.3 + i * 0.06), -6)}>
              <span className="lab">{lab}</span>
              <span>{val}</span>
            </div>
          ))}
        </div>
      </div>

      {QUEUE.map((q, i) => {
        const [label, tone] = q.to && t > q.at ? q.to : q.from;
        return (
          <div
            key={q.name}
            className="sc-card sc-queue"
            style={{ left: 246, top: 12 + i * 82, width: 222, ...enter(seg(t, 0.2 + i * 0.08, 0.32 + i * 0.08), 14) }}
          >
            <div className="sc-tt">{q.name}</div>
            <div className="sc-qrow">
              <span className={`sc-pill ${tone}`}>{label}</span>
              {q.note && <span className="lab">{q.note}</span>}
              {q.to && tone === "neg" && <span className="lab">limit $40</span>}
            </div>
          </div>
        );
      })}

      <div className="sc-card sc-approve" style={{ left: 246, top: 268, width: 222, ...enter(seg(t, 0.72, 0.84), 0, 8) }}>
        <span className="sc-tick">✓</span>
        <div>
          <div className="sc-tt">Approved by M. Chen</div>
          <div className="sc-dd">Lifecycle lead · 10:42 AM · logged with its evidence</div>
        </div>
      </div>
    </div>
  );
}

export const SCENES = [Unify, Segment, Campaign, Experiment, Control];
