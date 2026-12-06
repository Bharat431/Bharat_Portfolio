"use client";

import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import DomePendant from "./DomePendant";
import "./lamp-book.css";

type VT = { ready: Promise<void>; finished: Promise<void> };

export default function LampBookSection({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false); // off = your current dark book

  const toggle = ({ x, y }: { x: number; y: number }) => {
    const next = !on;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduce) {
      setOn(next);
      return;
    }

    const root = document.documentElement;
    root.classList.add("lamp-vt", next ? "lamp-vt-on" : "lamp-vt-off");
    const t = doc.startViewTransition(() => flushSync(() => setOn(next)));
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    t.ready
      .then(() => {
        const frames = [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`];
        root.animate(
          { clipPath: next ? frames : frames.reverse() },
          {
            duration: next ? 900 : 700,
            easing: "cubic-bezier(.6,0,.2,1)",
            fill: "both",
            pseudoElement: next ? "::view-transition-new(root)" : "::view-transition-old(root)",
          },
        );
      })
      .catch(() => {});
    t.finished.finally(() => root.classList.remove("lamp-vt", "lamp-vt-on", "lamp-vt-off"));
  };

  return (
    <div className="lamp-book" data-lamp={on ? "on" : "off"}>
      <div className="lamp-book__lamp">
        <DomePendant on={on} onToggle={toggle} />
        <p className="lamp-book__hint">{on ? "Pull to dim" : "Pull the cord"}</p>
      </div>
      <div className="lamp-book__stage">{children}</div>
    </div>
  );
}
