"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import "./smart-lock-beam.css";

type Rect = { x: number; y: number; w: number; h: number; label: string };

// Switch-on stutter: [milliseconds, brightness]
const FLICKER = [[0, 0], [90, 0.9], [130, 0.05], [210, 0.7], [250, 0.2], [330, 1]];
const black = (a: number) => `rgba(0,0,0,${a})`;

function sprite(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  return c;
}

export default function SmartLockBeam({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(true);
  const onRef = useRef(on);
  const switchedAt = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLCanvasElement>(null);
  const darkRef = useRef<HTMLCanvasElement>(null);
  const lightRef = useRef<HTMLCanvasElement>(null);

  const toggle = () => {
    onRef.current = !on;
    switchedAt.current = performance.now();
    setOn(!on);
  };

  useEffect(() => {
    const el = root.current!;
    const surface = surfaceRef.current!;
    const dark = darkRef.current!;
    const light = lightRef.current!;
    const sx = surface.getContext("2d")!;
    const dx = dark.getContext("2d")!;
    const lx = light.getContext("2d")!;
    const memory = document.createElement("canvas"); // afterglow
    const mx = memory.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const cut = sprite([[0, black(1)], [0.62, black(1)], [0.7, black(0.9)], [0.75, black(0.96)], [0.8, black(0.42)], [1, black(0)]]);
    const tint = sprite([[0, "rgba(255,255,252,.15)"], [0.5, "rgba(255,255,252,.075)"], [0.7, "rgba(255,255,252,.06)"], [0.76, "rgba(255,255,252,.2)"], [0.82, "rgba(255,255,252,.035)"], [1, "rgba(0,0,0,0)"]]);

    let W = 0, H = 0, D = 1;
    const aim = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let shape: { rx: number; ry: number } | null = null;
    let lastMove = -1e9;
    let locked = -1;
    let lockedAt = 0;
    let room = 0;

    const resize = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      D = Math.min(1.5, window.devicePixelRatio || 1);
      for (const c of [surface, dark, light, memory]) {
        c.width = W * D;
        c.height = H * D;
      }
      // Plaster grain, so the beam has a surface to land on.
      sx.setTransform(D, 0, 0, D, 0, 0);
      sx.fillStyle = "#211e22";
      sx.fillRect(0, 0, W, H);
      const n = document.createElement("canvas");
      n.width = n.height = 180;
      const nx = n.getContext("2d")!;
      const im = nx.createImageData(180, 180);
      for (let i = 0; i < im.data.length; i += 4) {
        im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255;
        im.data[i + 3] = 17;
      }
      nx.putImageData(im, 0, 0);
      sx.fillStyle = sx.createPattern(n, "repeat")!;
      sx.fillRect(0, 0, W, H);
      if (!pos.x) {
        pos.x = aim.x = W * 0.3;
        pos.y = aim.y = H * 0.3;
      }
    };

    // Every element with data-lock="LABEL" is a target the beam can snap to.
    const targets = (): Rect[] => {
      const base = el.getBoundingClientRect();
      return Array.from(el.querySelectorAll<HTMLElement>("[data-lock]")).map((t) => {
        const r = t.getBoundingClientRect();
        return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, label: t.dataset.lock || "OPEN" };
      });
    };

    const point = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      aim.x = clientX - r.left;
      aim.y = clientY - r.top;
      lastMove = performance.now();
    };
    const onPointer = (e: PointerEvent) => point(e.clientX, e.clientY);
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches(":focus-visible")) return;
      const r = t.getBoundingClientRect();
      point(r.left + r.width / 2, r.top + r.height / 2);
    };
    el.addEventListener("pointermove", onPointer);
    el.addEventListener("pointerdown", onPointer);
    el.addEventListener("focusin", onFocus);

    const draw = (ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, x - rx, y - ry, rx * 2, ry * 2);
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const t = now / 1000;
      const isOn = onRef.current;
      const rects = targets();
      const idle = now - lastMove > 3500;

      // When nobody is aiming, tour the headline and each target.
      if (idle && !reduce) {
        const i = Math.floor(t / 2.6) % (rects.length + 1);
        const q = rects[i - 1];
        aim.x = q ? q.x + q.w / 2 : W * 0.3;
        aim.y = q ? q.y + q.h / 2 : H * 0.28;
      }

      let hit = -1;
      let best = 46; // snap distance in pixels
      rects.forEach((q, i) => {
        const d = Math.hypot(Math.max(q.x - aim.x, 0, aim.x - q.x - q.w), Math.max(q.y - aim.y, 0, aim.y - q.y - q.h));
        if (d < best) {
          best = d;
          hit = i;
        }
      });
      if (hit !== locked) {
        locked = hit;
        lockedAt = now;
      }
      const lock = isOn && hit >= 0 ? rects[hit] : null;

      const ease = reduce ? 1 : 0.14;
      const gx = lock ? lock.x + lock.w / 2 : aim.x;
      const gy = lock ? lock.y + lock.h / 2 : aim.y;
      pos.x += (gx - pos.x) * ease;
      pos.y += (gy - pos.y) * ease;
      const jitter = reduce || lock ? 0 : 0.6;
      const x = pos.x + jitter * (Math.sin(t * 7.3) + Math.sin(t * 2.9) * 1.6);
      const y = pos.y + jitter * (Math.cos(t * 6.1) + Math.sin(t * 2.1) * 1.6);

      const size = Math.max(220, Math.min(W, 1000) * 0.44);
      const goal = lock ? { rx: Math.max(120, lock.w * 0.95), ry: lock.h * 1.9 } : { rx: size * 0.85, ry: size * 0.78 };
      shape = shape || { ...goal };
      shape.rx += (goal.rx - shape.rx) * ease;
      shape.ry += (goal.ry - shape.ry) * ease;
      const { rx, ry } = shape;

      room += ((isOn ? 0 : 1) - room) * (reduce ? 1 : 0.07);
      let power = 0;
      if (isOn) {
        const ms = now - switchedAt.current - 420;
        if (reduce) power = 1;
        else for (const [at, v] of FLICKER) if (ms >= at) power = v;
      }

      // Afterglow memory
      mx.setTransform(D, 0, 0, D, 0, 0);
      mx.globalCompositeOperation = "destination-out";
      mx.fillStyle = black(0.008);
      mx.fillRect(0, 0, W, H);
      mx.globalCompositeOperation = "source-over";
      if (power > 0.5) draw(mx, cut, x, y, rx * 0.8, ry * 0.8, 0.09);

      // Darkness with the beam cut out of it
      dx.setTransform(D, 0, 0, D, 0, 0);
      dx.globalCompositeOperation = "source-over";
      dx.clearRect(0, 0, W, H);
      dx.fillStyle = black((1 - room) * 0.965);
      dx.fillRect(0, 0, W, H);
      dx.globalCompositeOperation = "destination-out";
      if (isOn) {
        dx.globalAlpha = 0.24;
        dx.drawImage(memory, 0, 0, W, H);
        dx.globalAlpha = 1;
      }
      if (power > 0) {
        draw(dx, cut, x, y, rx, ry, power);
        const g = dx.createRadialGradient(x, y, 0, x, y, rx * 2.4);
        g.addColorStop(0, black(0.16 * power));
        g.addColorStop(1, black(0));
        dx.fillStyle = g;
        dx.fillRect(0, 0, W, H);
      }

      // Coloured light and the beam in the air
      lx.setTransform(D, 0, 0, D, 0, 0);
      lx.globalCompositeOperation = "source-over";
      lx.clearRect(0, 0, W, H);
      if (power > 0) {
        lx.globalCompositeOperation = "lighter";
        draw(lx, tint, x, y, rx, ry, power);
        const src = { x: W * 0.62, y: H * 1.3 };
        const ang = Math.atan2(y - src.y, x - src.x);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        const g = lx.createLinearGradient(src.x, src.y, x, y);
        g.addColorStop(0, `rgba(200,222,255,${0.04 * power})`);
        g.addColorStop(1, "rgba(200,222,255,0)");
        lx.fillStyle = g;
        for (const spread of [0.45, 0.62, 0.78]) {
          lx.beginPath();
          lx.moveTo(src.x + nx * 14, src.y + ny * 14);
          lx.lineTo(x + nx * ry * spread, y + ny * ry * spread);
          lx.lineTo(x - nx * ry * spread, y - ny * ry * spread);
          lx.lineTo(src.x - nx * 14, src.y - ny * 14);
          lx.fill();
        }
      }

      // Lock brackets and label
      if (lock && power > 0.5) {
        const q = reduce ? 1 : Math.min(1, (now - lockedAt) / 320);
        const gap = 8 + (1 - q) * 26;
        const a = lock.x - gap, b = lock.y - gap, c = lock.x + lock.w + gap, d = lock.y + lock.h + gap;
        lx.globalCompositeOperation = "source-over";
        lx.globalAlpha = q;
        lx.strokeStyle = "#ff4d6d";
        lx.lineWidth = 2;
        lx.beginPath();
        for (const [px, py, hx, vy] of [[a, b, 1, 1], [c, b, -1, 1], [a, d, 1, -1], [c, d, -1, -1]]) {
          lx.moveTo(px + hx * 14, py);
          lx.lineTo(px, py);
          lx.lineTo(px, py + vy * 14);
        }
        lx.stroke();
        lx.fillStyle = "#ff8097";
        lx.font = "700 11px ui-monospace, monospace";
        lx.fillText(`● LOCKED · ${lock.label}`, a, d + 18);
        lx.globalAlpha = 1;
      }

      // Text shadows fall away from the beam
      el.style.setProperty("--sx", `${(((W * 0.3 - x) / W) * 22 * (1 - room)).toFixed(1)}px`);
      el.style.setProperty("--sy", `${(((H * 0.3 - y) / H) * 18 * (1 - room) + 3).toFixed(1)}px`);

      raf = requestAnimationFrame(frame);
    };

    let raf = 0;
    let seen = false;
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    // Animate only while the section is on screen.
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (!entry.isIntersecting) return;
      if (!seen) {
        seen = true;
        switchedAt.current = performance.now();
      }
      raf = requestAnimationFrame(frame);
    });
    io.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      el.removeEventListener("pointermove", onPointer);
      el.removeEventListener("pointerdown", onPointer);
      el.removeEventListener("focusin", onFocus);
    };
  }, []);

  return (
    <div ref={root} className="slb" data-on={on}>
      <canvas ref={surfaceRef} className="slb__layer slb__surface" aria-hidden="true" />
      <div className="slb__content">{children}</div>
      <canvas ref={darkRef} className="slb__layer slb__dark" aria-hidden="true" />
      <canvas ref={lightRef} className="slb__layer slb__light" aria-hidden="true" />
      <button type="button" className="slb__toggle" aria-pressed={on} onClick={toggle}>
        Flashlight {on ? "on" : "off"}
      </button>
    </div>
  );
}
