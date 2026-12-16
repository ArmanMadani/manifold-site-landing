"use client";

import { useEffect, useRef } from "react";

// Fades its children out as the page scrolls, fully gone after `distance`
// (a fraction of the viewport height). Used for the home screen's bottom bar.
export default function ScrollFade({ distance = 0.45, className = "", children }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let raf = 0;
    const update = () => {
      raf = 0;
      const k = Math.min(1, window.scrollY / (window.innerHeight * distance));
      el.style.opacity = String(1 - k);
      el.style.visibility = k >= 1 ? "hidden" : "";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [distance]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
