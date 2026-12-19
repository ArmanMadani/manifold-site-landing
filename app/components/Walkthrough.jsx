"use client";

import { useEffect, useRef, useState } from "react";
import { SCENES, Stage } from "./WalkScenes";

// Product walkthrough, after coframe.com. The block pins to the screen while
// the page scrolls through it, advancing one step per stretch of scrolling.
// Desktop: the step list on the left opens the current step's text and its
// visual crossfades in on the right; clicking a step scrolls to it. Phones:
// only the current step's text shows, centered, with one visual below it,
// and both crossfade as the finger scrolls.

const num = (i) => String(i + 1).padStart(2, "0");

export default function Walkthrough({ steps }) {
  const trackRef = useRef(null);
  // 0 to steps.length: which step, and how far through it
  const [progress, setProgress] = useState(0);
  const [reduce, setReduce] = useState(false);
  const active = Math.min(steps.length - 1, Math.floor(progress));

  useEffect(() => {
    const track = trackRef.current;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = track.getBoundingClientRect();
      const pin = track.firstElementChild;
      // distance scrolled while the block is pinned, split evenly per step
      const span = r.height - pin.offsetHeight;
      const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
      const p = span > 0 ? Math.min(0.999, Math.max(0, (pinTop - r.top) / span)) : 0;
      setProgress(p * steps.length);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // Pin the block centered in the screen below the nav, so it doesn't
    // leave a band of empty page underneath it
    const pin = track.firstElementChild;
    setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const place = () => {
      const nav = document.querySelector(".nav");
      const below = nav ? nav.getBoundingClientRect().bottom : 0;
      const room = window.innerHeight - below - pin.offsetHeight;
      pin.style.top = `${Math.round(below + Math.max(16, room / 2))}px`;
      onScroll();
    };
    const ro = new ResizeObserver(place);
    ro.observe(pin);
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", place);
      cancelAnimationFrame(raf);
    };
  }, [steps.length]);

  // Scroll to the middle of step i's stretch
  const go = (i) => {
    const track = trackRef.current;
    const pin = track.firstElementChild;
    const r = track.getBoundingClientRect();
    const span = r.height - pin.offsetHeight;
    const pinTop = parseFloat(getComputedStyle(pin).top) || 0;
    window.scrollTo({ top: window.scrollY + r.top - pinTop + (span * (i + 0.5)) / steps.length });
  };

  // A scene plays over the first 80% of its step's stretch, then holds;
  // with reduced motion each scene shows finished
  const sceneT = (i) =>
    reduce ? (i <= active ? 1 : 0) : Math.min(1, Math.max(0, (progress - i) / 0.8));

  return (
    <div className="walk" ref={trackRef} style={{ "--steps": steps.length }}>
      <div className="walk__pin">
        <ol className="walk__steps">
          {steps.map((step, i) => (
            <li key={step.title} className="walk__step" data-active={i === active}>
              <div className="walk__fold walk__fold--num">
                <span className="walk__num">{num(i)}</span>
              </div>
              <h3 className="walk__heading">
                <button
                  type="button"
                  className="walk__title"
                  onClick={() => go(i)}
                  aria-current={i === active ? "step" : undefined}
                >
                  {step.title}
                </button>
              </h3>
              <div className="walk__fold">
                <p className="walk__body">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* one visual at a time, crossfading */}
        <div className="walk__stage" aria-hidden="true">
          {steps.map((step, i) => (
            <div key={step.title} className="walk__slide" data-active={i === active}>
              <Scene i={i} t={sceneT(i)} />
            </div>
          ))}
        </div>

        {/* phones: where you are in the five steps */}
        <div className="walk__dots">
          {steps.map((step, i) => (
            <button
              key={step.title}
              type="button"
              className="walk__dot"
              data-active={i === active}
              onClick={() => go(i)}
              aria-label={`Step ${i + 1}: ${step.title}`}
            />
          ))}
        </div>
      </div>
      <div className="walk__spacer" aria-hidden="true" />
    </div>
  );
}

function Scene({ i, t }) {
  const Draw = SCENES[i];
  return (
    <div className="walk__visual">
      <Stage>
        <Draw t={t} />
      </Stage>
    </div>
  );
}
