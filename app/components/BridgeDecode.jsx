"use client";

import { useLoop } from "./plot";

// A small ASCII Golden Gate that decodes into a line of text and back.
// The bridge's characters flicker out one by one while the text's
// characters flicker in (both drawing from bridge-like glyphs), the text
// holds, then it all runs in reverse.

const ART = [
  "       #               #       ",
  "      /#\\.           ./#\\      ",
  "    /' #  `.       .'  # '\\    ",
  " /'    #  : `-._.-' :  #    '\\ ",
  "=======#===============#=======",
  " ~  ~~ # ~   ~~  ~ ~   # ~~  ~ ",
];
const NOISE = "#=:/\\.'`~-_|+*";

// Timeline (ms)
const BRIDGE = 4500; // bridge holds
const SWAP = 3200; // bridge → text, staggered per character
const TEXT = 8000; // text holds
const CYCLE = BRIDGE + SWAP + TEXT + SWAP;
const FLICKER = 650; // how long a character flickers before it settles
const TICK = 140; // noise glyphs change at this rate

const seeded = (n) => {
  const x = Math.sin(n * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
// Noise glyph for character `i` at time `t`: steady within a tick, so
// flicker speed doesn't depend on frame rate (and t = 0 renders the same on
// server and client)
const noise = (t, i) => NOISE[Math.floor(seeded(Math.floor(t / TICK) * 131 + i) * NOISE.length)];

const CELLS = ART.flatMap((row, r) =>
  [...row].map((c, col) => ({ c, r, col }))
).map((cell, i) => ({ ...cell, order: seeded(i + 11) }));

// Split text into characters, keeping a variation selector with its base
const split = (text) =>
  Array.from(text).reduce((out, ch) => {
    if (ch === "︎" || ch === "️") out[out.length - 1] += ch;
    else out.push(ch);
    return out;
  }, []);

// Where a character is in its swap: "a" (first state), "flicker", or "b"
function phase(t, start, order) {
  const at = start + order * (SWAP - FLICKER);
  if (t < at) return "a";
  if (t < at + FLICKER) return "flicker";
  return "b";
}

export default function BridgeDecode({ text, label, className = "" }) {
  const chars = split(text);
  const order = chars.map((_, i) => 0.6 * (i / (chars.length - 1)) + 0.4 * seeded(i + 5));
  // Reduced motion parks on the text
  const t = useLoop(CYCLE, BRIDGE + SWAP);

  const encoding = t >= BRIDGE + SWAP + TEXT; // text → bridge half
  const swapStart = encoding ? BRIDGE + SWAP + TEXT : BRIDGE;

  // Bridge cells: shown in phase "a" of decoding, phase "b" of encoding
  const cellState = (o) => {
    const p = phase(t, swapStart, o);
    if (p === "flicker") return "flicker";
    return (p === "a") !== encoding ? "on" : "off";
  };
  // Text chars: the reverse
  const charState = (o) => {
    const p = phase(t, swapStart + (encoding ? 0 : 300), encoding ? 1 - o : o);
    if (p === "flicker") return "flicker";
    return (p === "b") !== encoding ? "on" : "off";
  };

  return (
    <div className={`bridge ${className}`} role="img" aria-label={label ?? text}>
      <pre className="bridge__art" aria-hidden="true">
        {ART.map((row, r) => (
          <span key={r} className="bridge__row">
            {[...row].map((c, col) => {
              if (c === " ") return " ";
              const i = r * ART[0].length + col;
              const s = cellState(CELLS[i].order);
              return (
                <span key={col} data-state={s}>
                  {s === "flicker" ? noise(t, i) : c}
                </span>
              );
            })}
            {"\n"}
          </span>
        ))}
      </pre>

      <p className="bridge__text" aria-hidden="true">
        {chars.map((c, i) => {
          if (c === " ") return <span key={i}> </span>;
          const s = charState(order[i]);
          return (
            <span
              key={i}
              className="bridge__char"
              data-state={s}
              data-heart={c.startsWith("\u2665") || undefined}
            >
              <span className="bridge__final">{c}</span>
              {s === "flicker" && <span className="bridge__noise">{noise(t, 1000 + i)}</span>}
            </span>
          );
        })}
      </p>
    </div>
  );
}
