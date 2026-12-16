"use client";

import { useEffect, useState } from "react";

// Liquid-glass refraction for an element's backdrop. Builds a displacement
// map shaped to the element's rounded rectangle: neutral in the middle, and
// across a bezel at the rim it pulls the backdrop inward, the way the thick
// edge of a lens bends what's behind it. Applied as `backdrop-filter:
// url(#id)`, which only Chromium supports; elsewhere the CSS falls back to a
// plain frost. The target gets `data-liquid` when the effect is live.

const BEZEL = 16; // px of rim that refracts
const SHIFT = 14; // max displacement, px

function buildMap(w, h, r) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  const hx = w / 2 - r;
  const hy = h / 2 - r;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // signed distance to the rounded rect (negative inside) and its normal
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - hx;
      const qy = Math.abs(py) - hy;
      let nx = 0;
      let ny = 0;
      let sd;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy);
        sd = len - r;
        nx = (qx / len) * Math.sign(px);
        ny = (qy / len) * Math.sign(py);
      } else if (qx > qy) {
        sd = qx - r;
        nx = Math.sign(px);
      } else {
        sd = qy - r;
        ny = Math.sign(py);
      }
      const depth = -sd; // px inside the edge
      const m = depth >= BEZEL ? 0 : Math.pow(1 - Math.max(0, depth) / BEZEL, 2);
      const i = (y * w + x) * 4;
      // sample from further inward: R/G = 128 ± displacement
      img.data[i] = 128 - nx * m * 127;
      img.data[i + 1] = 128 - ny * m * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export default function LiquidGlass({ id, targetRef, radius }) {
  const [map, setMap] = useState(null);

  useEffect(() => {
    const el = targetRef.current;
    const brands = navigator.userAgentData?.brands ?? [];
    if (!el || !brands.some((b) => /Chromium/.test(b.brand))) return;

    let last = "";
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      const key = `${w}x${h}`;
      if (!w || !h || key === last) return;
      last = key;
      setMap({ w, h, href: buildMap(w, h, radius) });
      el.dataset.liquid = "true";
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      delete el.dataset.liquid;
    };
  }, [targetRef, radius]);

  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      {map && (
        <filter
          id={id}
          x="0"
          y="0"
          width={map.w}
          height={map.h}
          filterUnits="userSpaceOnUse"
          primitiveUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={map.href}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            preserveAspectRatio="none"
            result="map"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale={SHIFT * 2}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      )}
    </svg>
  );
}
