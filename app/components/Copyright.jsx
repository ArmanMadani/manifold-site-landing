"use client";

import { useEffect, useRef } from "react";
import { CYCLE, loopStart } from "./plot";

// Copyright between two bars that close to a blinking cursor and reopen.
// The motion is CSS; on mount it's offset onto the footer's shared clock.
export default function Copyright({ className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el.style.setProperty("--cycle", `${CYCLE}ms`);
    el.style.setProperty("--offset", `${-(performance.now() - loopStart())}ms`);
    el.dataset.running = "true";
  }, []);

  return (
    <p ref={ref} className={`copyright ${className}`}>
      <span className="copyright__bar copyright__bar--l" aria-hidden="true">
        <i />
      </span>
      <span className="copyright__text">Copyright 2027</span>
      <span className="copyright__bar copyright__bar--r" aria-hidden="true">
        <i />
      </span>
    </p>
  );
}
