"use client";

import { useEffect, useId, useRef } from "react";

type Props = {
  on: boolean;
  /** Called when the cord is pulled. Receives the bulb position in viewport pixels. */
  onToggle: (bulb: { x: number; y: number }) => void;
  shadeColor?: string;
};

const W = 300;
const SEGMENTS = 14;
const CORD = 105; // cord length in SVG units
const ANCHOR = { x: 46, y: 254 }; // where the cord leaves the shade
const MAX_SWING = 0.32; // radians

type Pt = { x: number; y: number; ox: number; oy: number };
type Drag = { type: "cord" | "shade"; id: number; x: number; y: number; sx: number; sy: number; ox: number; oy: number; grab: number; moved: number };

export default function DomePendant({ on, onToggle, shadeColor = "#2f555c" }: Props) {
  const uid = useId().replace(/:/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const url = (n: string) => `url(#${id(n)})`;

  const svg = useRef<SVGSVGElement>(null);
  const rig = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const glowA = useRef<SVGGElement>(null);
  const glowB = useRef<SVGGElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const knob = useRef<SVGGElement>(null);
  const hit = useRef<SVGCircleElement>(null);
  const shade = useRef<SVGRectElement>(null);
  const tugRef = useRef<() => void>(() => {});

  // Keep the latest props readable inside the animation loop without restarting it.
  const onRef = useRef(on);
  const toggleRef = useRef(onToggle);

  useEffect(() => {
    onRef.current = on;
    toggleRef.current = onToggle;
  }, [on, onToggle]);

  useEffect(() => {
    const el = svg.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let th = reduce ? 0 : 0.06;
    let om = 0;
    let drag: Drag | null = null;
    let armed = true;
    let tugT = -1;
    let glow = onRef.current ? 1 : 0;

    const world = (x: number, y: number) => ({
      x: W / 2 + x * Math.cos(th) - y * Math.sin(th),
      y: x * Math.sin(th) + y * Math.cos(th),
    });

    const a0 = world(ANCHOR.x, ANCHOR.y);
    const pts: Pt[] = Array.from({ length: SEGMENTS }, (_, i) => {
      const y = a0.y + (CORD * i) / (SEGMENTS - 1);
      return { x: a0.x, y, ox: a0.x, oy: y };
    });

    const bulbOnScreen = () => {
      const b = world(0, 260);
      const p = new DOMPoint(b.x, b.y).matrixTransform(el.getScreenCTM()!);
      return { x: p.x, y: p.y };
    };

    const toSvg = (e: PointerEvent) =>
      new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM()!.inverse());

    const begin = (type: Drag["type"]) => (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation(); // keep the book from reading this as a page drag
      const p = toSvg(e);
      const k = pts[SEGMENTS - 1];
      drag = { type, id: e.pointerId, x: p.x, y: p.y, sx: p.x, sy: p.y, ox: k.x - p.x, oy: k.y - p.y, grab: Math.atan2(-(p.x - W / 2), p.y) - th, moved: 0 };
      armed = true;
      tugT = -1;
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = toSvg(e);
      drag.x = p.x;
      drag.y = p.y;
      drag.moved = Math.max(drag.moved, Math.hypot(p.x - drag.sx, p.y - drag.sy));
    };
    const tug = () => {
      tugT = 0;
      armed = true;
    };
    tugRef.current = tug;
    const end = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const tap = drag.type === "cord" && drag.moved < 5 && e.type === "pointerup";
      drag = null;
      if (tap) tug();
    };

    const startCord = begin("cord");
    const startShade = begin("shade");
    const noScroll = (e: TouchEvent) => e.preventDefault();
    const knobEl = hit.current!;
    const shadeEl = shade.current!;
    knobEl.addEventListener("pointerdown", startCord);
    shadeEl.addEventListener("pointerdown", startShade);
    knobEl.addEventListener("touchstart", noScroll, { passive: false });
    shadeEl.addEventListener("touchstart", noScroll, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

    const step = (dt: number) => {
      // 1. The lamp: a damped pendulum.
      if (drag?.type === "shade") {
        const goal = Math.max(-MAX_SWING, Math.min(MAX_SWING, Math.atan2(-(drag.x - W / 2), drag.y) - drag.grab));
        const next = th + (goal - th) * 0.25;
        om = (next - th) / dt;
        th = next;
      } else {
        let torque = 0;
        if (drag?.type === "cord") {
          const dx = drag.x + drag.ox - world(ANCHOR.x, ANCHOR.y).x;
          torque = Math.max(-1, Math.min(1, dx / 120)) * -1.6;
        }
        om += (-11 * Math.sin(th) - 0.55 * om + torque) * dt;
        th += om * dt;
        if (Math.abs(th) > MAX_SWING) {
          th = Math.sign(th) * MAX_SWING;
          om *= -0.3;
        }
      }

      // 2. The cord: a Verlet rope with a weighted knob.
      const a = world(ANCHOR.x, ANCHOR.y);
      const last = pts[SEGMENTS - 1];
      for (let i = 1; i < SEGMENTS; i++) {
        const p = pts[i];
        const vx = (p.x - p.ox) * 0.988;
        const vy = (p.y - p.oy) * 0.988;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + 1500 * dt * dt;
      }
      let held: { x: number; y: number } | null = null;
      if (drag?.type === "cord") held = { x: drag.x + drag.ox, y: drag.y + drag.oy };
      else if (tugT >= 0) {
        tugT += dt;
        const u = tugT / 0.28;
        if (u >= 1) tugT = -1;
        else held = { x: a.x + 7 * u, y: a.y + CORD + 46 * Math.sin(u * Math.PI * 0.62) };
      }
      if (held) {
        let dx = held.x - a.x;
        let dy = held.y - a.y;
        let d = Math.hypot(dx, dy);
        const max = CORD + 48;
        if (d > max) {
          dx *= max / d;
          dy *= max / d;
          d = max;
        }
        last.x = a.x + dx;
        last.y = a.y + dy;
        if (armed && d - CORD > 26 && dy > 0) {
          armed = false;
          om += 0.12;
          toggleRef.current(bulbOnScreen());
        }
        if (d - CORD < 8) armed = true;
      }
      pts[0].x = a.x;
      pts[0].y = a.y;
      const rest = CORD / (SEGMENTS - 1);
      const seg = held ? Math.max(rest, Math.hypot(last.x - a.x, last.y - a.y) / (SEGMENTS - 1)) : rest;
      for (let n = 0; n < 40; n++) {
        for (let i = 0; i < SEGMENTS - 1; i++) {
          const p = pts[i];
          const q = pts[i + 1];
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          const err = (d - seg) / d;
          const wp = i === 0 ? 0 : 1;
          const wq = i + 1 === SEGMENTS - 1 ? (held ? 0 : 0.25) : 1;
          const s = wp + wq;
          if (!s) continue;
          p.x += (dx * err * wp) / s;
          p.y += (dy * err * wp) / s;
          q.x -= (dx * err * wq) / s;
          q.y -= (dy * err * wq) / s;
        }
      }
    };

    const draw = () => {
      rig.current!.setAttribute("transform", `translate(${W / 2} 0) rotate(${(th * 180) / Math.PI})`);
      let d = `M${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < SEGMENTS - 1; i++) {
        d += ` Q${pts[i].x} ${pts[i].y} ${(pts[i].x + pts[i + 1].x) / 2} ${(pts[i].y + pts[i + 1].y) / 2}`;
      }
      const k = pts[SEGMENTS - 1];
      const j = pts[SEGMENTS - 2];
      cord.current!.setAttribute("d", `${d} L${k.x} ${k.y}`);
      const angle = (Math.atan2(k.y - j.y, k.x - j.x) * 180) / Math.PI - 90;
      knob.current!.setAttribute("transform", `translate(${k.x} ${k.y}) rotate(${angle})`);
      knobEl.setAttribute("cx", String(k.x));
      knobEl.setAttribute("cy", String(k.y + 8));
      glowA.current!.style.opacity = glowB.current!.style.opacity = String(glow);
      body.current!.style.filter = `brightness(${0.6 + 0.4 * glow})`;
    };

    let raf = 0;
    let prev = performance.now();
    let acc = 0;
    const frame = (now: number) => {
      acc += Math.min(0.05, (now - prev) / 1000);
      prev = now;
      while (acc >= 1 / 120) {
        step(1 / 120);
        acc -= 1 / 120;
      }
      glow += ((onRef.current ? 1 : 0) - glow) * 0.2;
      draw();
      raf = requestAnimationFrame(frame);
    };
    // Only animate while the lamp is on screen.
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting) {
        prev = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    draw();
    io.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      knobEl.removeEventListener("pointerdown", startCord);
      shadeEl.removeEventListener("pointerdown", startShade);
      knobEl.removeEventListener("touchstart", noScroll);
      shadeEl.removeEventListener("touchstart", noScroll);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, []);

  return (
    <svg ref={svg} className="dome-pendant" viewBox={`0 0 ${W} 520`} preserveAspectRatio="xMidYMin meet">
      <defs>
        <linearGradient id={id("cone")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffbe6e" stopOpacity="0.65" />
          <stop offset="1" stopColor="#ffbe6e" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("halo")}>
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffbe6e" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffbe6e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("sheen")} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.6" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={id("brass")} x1="0" x2="1">
          <stop offset="0" stopColor="#5c4318" />
          <stop offset="0.28" stopColor="#c89d4c" />
          <stop offset="0.4" stopColor="#fff0bd" />
          <stop offset="0.62" stopColor="#a87c2f" />
          <stop offset="1" stopColor="#4a340f" />
        </linearGradient>
        <filter id={id("soft")} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>

      <rect x="120" y="0" width="60" height="12" rx="4" fill={url("brass")} />

      <g ref={rig}>
        <g ref={glowA}>
          <path d="M-80 250 L80 250 L190 520 L-190 520Z" fill={url("cone")} filter={url("soft")} />
        </g>
        <line x1="0" y1="0" x2="0" y2="150" stroke="#1c1c1f" strokeWidth="3.5" />
        <g ref={body}>
          <rect x="-17" y="140" width="34" height="36" rx="5" fill={url("brass")} />
          <path d="M-23 172 C-70 176 -100 207 -104 250 L104 250 C100 207 70 176 23 172Z" fill={shadeColor} />
          <path d="M-23 172 C-70 176 -100 207 -104 250 L104 250 C100 207 70 176 23 172Z" fill={url("sheen")} />
          <rect x="-107" y="246" width="214" height="8" rx="4" fill={url("brass")} />
          <ellipse cx="0" cy="253" rx="98" ry="9" fill="#d9d2c2" />
          <path d="M-22 253 a22 22 0 0 0 44 0Z" fill="#cbc6ba" />
        </g>
        <g ref={glowB}>
          <ellipse cx="0" cy="253" rx="97" ry="9" fill="#ffd9a0" />
          <path d="M-22 253 a22 22 0 0 0 44 0Z" fill="#fff" />
          <circle cx="0" cy="265" r="85" fill={url("halo")} />
        </g>
        <rect ref={shade} className="dome-pendant__hit" x="-108" y="135" width="216" height="122" />
      </g>

      <path ref={cord} fill="none" stroke="#c0392f" strokeWidth="3" strokeLinecap="round" />
      <g ref={knob}>
        <ellipse cy="9" rx="9" ry="13" fill="#b98350" />
        <ellipse cx="-3" cy="5" rx="2.5" ry="5" fill="#fff" opacity="0.35" />
        <rect x="-4" y="-6" width="8" height="5" rx="2" fill={url("brass")} />
      </g>
      <circle
        ref={hit}
        className="dome-pendant__hit"
        r="30"
        tabIndex={0}
        role="switch"
        aria-checked={on}
        aria-label="Lamp pull cord"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            tugRef.current();
          }
        }}
      />
    </svg>
  );
}
