"use client";

import { useEffect, useRef } from "react";

/* Open water seen from straight above, behind the home screen.

   Two layers. The swell is drawn on the GPU: a few drifting octaves of
   noise make a height field, whose slopes catch a soft sky reflection.
   The ripples are a small wave simulation on the CPU (the classic
   two-buffer ripple scheme) that the cursor disturbs as it moves; its
   heights go up as a texture each frame and bend the surface in the shader.
   The layer is fixed to the viewport and fades out as the page scrolls, so
   the sections below sit on plain paper. Colors after llmh.com's water. */

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; // canvas pixels
uniform float uScale; // canvas pixels per CSS pixel
uniform float uTime;
uniform sampler2D uRipple;
uniform vec2 uTexel; // one ripple cell in uv
out vec4 outColor;

// gradient noise
vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}

// the swell: octaves drifting in different directions, lightly warped.
// Weighted toward the broad octaves and slowed, so it rolls rather than
// chops.
float swell(vec2 p) {
  float t = uTime * 0.7;
  vec2 w = p + 0.35 * vec2(noise(p * 0.5 + t * 0.05), noise(p * 0.5 - t * 0.04 + 7.3));
  float h = 0.0;
  h += 0.60 * noise(w * 1.0 + vec2(t * 0.10, t * 0.06));
  h += 0.26 * noise(w * 2.1 + vec2(-t * 0.13, t * 0.09));
  h += 0.10 * noise(w * 4.3 + vec2(t * 0.17, -t * 0.12));
  h += 0.04 * noise(w * 8.7 + vec2(-t * 0.22, -t * 0.19));
  return h;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  // measured in CSS pixels, so the swell keeps its size across screens
  vec2 p = frag / (300.0 * uScale);

  float e = 0.02;
  float h = swell(p);
  vec2 grad = vec2(swell(p + vec2(e, 0)) - h, swell(p + vec2(0, e)) - h) / e;

  // ripples (texture rows run top to bottom)
  vec2 ruv = vec2(uv.x, 1.0 - uv.y);
  float r = texture(uRipple, ruv).r;
  vec2 rg = vec2(texture(uRipple, ruv + vec2(uTexel.x, 0)).r - texture(uRipple, ruv - vec2(uTexel.x, 0)).r,
                 -(texture(uRipple, ruv + vec2(0, uTexel.y)).r - texture(uRipple, ruv - vec2(0, uTexel.y)).r));

  vec3 n = normalize(vec3(-grad * 0.3 - rg * 2.2, 1.0));

  // palette: deep navy, slate blue, pale sky (a touch bluer than teal)
  vec3 deep = vec3(0.020, 0.150, 0.262);
  vec3 mid = vec3(0.180, 0.282, 0.395);
  vec3 sky = vec3(0.560, 0.620, 0.705);

  vec3 col = mix(deep, mid, smoothstep(-0.55, 0.65, h + r * 0.6));
  // sky glints on slopes facing the light, soft and broad
  vec3 L = normalize(vec3(-0.35, 0.45, 1.0));
  float glint = pow(max(dot(n, L), 0.0), 40.0);
  float sheen = pow(1.0 - n.z, 1.4);
  col += sky * (glint * 0.26 + sheen * 0.9);
  // a gentle falloff toward the corners
  float v = smoothstep(1.25, 0.35, length(uv - 0.5));
  col *= mix(0.82, 1.0, v);
  outColor = vec4(col, 1.0);
}`;

const CELL = 6; // CSS px per ripple cell
const DAMP = 0.985; // ripple energy kept per step
const STEP = 1000 / 60; // ripple simulation step, ms
const RENDER_SCALE = 0.75; // the water is soft; render below CSS resolution

export default function Ocean() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    // Without WebGL (or if it fails) the layer's CSS color stands in
    if (!gl || gl.isContextLost()) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- GL setup
    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("Ocean shader:", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT);
    const fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    gl.uniform1f(gl.getUniformLocation(prog, "uScale"), RENDER_SCALE);
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uTexel = gl.getUniformLocation(prog, "uTexel");
    gl.uniform1i(gl.getUniformLocation(prog, "uRipple"), 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    // ---- Ripple simulation
    let sw = 0, sh = 0, prev, cur;
    const resizeSim = () => {
      sw = Math.max(8, Math.ceil(innerWidth / CELL));
      sh = Math.max(8, Math.ceil(innerHeight / CELL));
      prev = new Float32Array(sw * sh);
      cur = new Float32Array(sw * sh);
      gl.uniform2f(uTexel, 1 / sw, 1 / sh);
      upload();
    };
    const upload = () =>
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, sw, sh, 0, gl.RED, gl.FLOAT, cur);
    const step = () => {
      for (let y = 1; y < sh - 1; y++)
        for (let x = 1; x < sw - 1; x++) {
          const i = y * sw + x;
          prev[i] = ((cur[i - 1] + cur[i + 1] + cur[i - sw] + cur[i + sw]) * 0.5 - prev[i]) * DAMP;
        }
      const t = prev;
      prev = cur;
      cur = t;
    };
    // A soft round push into the surface
    const disturb = (cx, cy, amount) => {
      const x0 = Math.round(cx / CELL), y0 = Math.round(cy / CELL);
      const R = 2;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const x = x0 + dx, y = y0 + dy;
          if (x < 1 || y < 1 || x >= sw - 1 || y >= sh - 1) continue;
          const f = 1 - Math.hypot(dx, dy) / (R + 1);
          if (f > 0) cur[y * sw + x] -= amount * f;
        }
    };

    // ---- Sizing
    const resize = () => {
      canvas.width = Math.max(1, Math.round(innerWidth * RENDER_SCALE));
      canvas.height = Math.max(1, Math.round(innerHeight * RENDER_SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      resizeSim();
    };
    resize();

    // ---- Pointer: stamp along the path since the last event. Only a mouse
    // ripples the water: on touch screens a swipe is a scroll, and ripples
    // chasing it fight the snap down to the sections, so there the water only
    // swells.
    const canRipple = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let last = null;
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      if (window.scrollY > innerHeight * 0.6) return void (last = null);
      const x = e.clientX, y = e.clientY;
      if (last) {
        const d = Math.hypot(x - last.x, y - last.y);
        const n = Math.min(40, Math.ceil(d / (CELL * 1.5)));
        const amount = Math.min(1.6, 0.25 + d * 0.02);
        for (let k = 1; k <= n; k++)
          disturb(last.x + ((x - last.x) * k) / n, last.y + ((y - last.y) * k) / n, amount / Math.sqrt(n));
      }
      last = { x, y };
      start();
    };
    const onLeave = () => (last = null);

    // ---- Loop
    let raf = 0;
    let acc = 0;
    let lastT = performance.now();
    const t0 = lastT;
    const frame = (now) => {
      raf = 0;
      if (window.scrollY > innerHeight * 0.75) return; // faded out: rest
      const dt = Math.min(100, now - lastT);
      lastT = now;
      acc += dt;
      if (canRipple) {
        while (acc >= STEP) {
          step();
          acc -= STEP;
        }
        upload();
      }
      gl.uniform1f(uTime, reduce ? 0 : (now - t0) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce || last) raf = requestAnimationFrame(frame);
    };
    function start() {
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    const onScroll = () => start();
    const onResize = () => {
      resize();
      start();
    };
    if (canRipple) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    start();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      // (the context is kept: a remount on the same canvas reuses it)
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  return <canvas ref={canvasRef} className="ocean" aria-hidden="true" />;
}
