"use client";

import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

type Segment = {
  text: string;
  className?: string;
};

type TypewriterProps = {
  segments: Segment[];
  active?: boolean;
  speed?: number;
  startDelay?: number;
  as?: ElementType;
  className?: string;
  inline?: boolean;
  cursor?: boolean;
  id?: string;
};

/**
 * Types text out segment by segment, terminal-style. A hidden copy of the full
 * text reserves the final layout so nothing reflows while the characters land.
 */
export function Typewriter({
  segments,
  active = true,
  speed = 24,
  startDelay = 0,
  as: Tag = "span",
  className,
  inline = false,
  cursor = true,
  id,
}: TypewriterProps) {
  const fullText = segments.map((segment) => segment.text).join("");
  const [count, setCount] = useState(0);
  const timerRef = useRef<number>(0);

  useEffect(() => {
    window.clearTimeout(timerRef.current);

    if (!active) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let index = 0;
    let startTimer = 0;

    const tick = () => {
      index += 1;
      setCount(index);
      if (index < fullText.length) {
        timerRef.current = window.setTimeout(tick, speed);
      }
    };

    if (reduced) {
      startTimer = window.setTimeout(() => setCount(fullText.length), 0);
    } else {
      startTimer = window.setTimeout(() => {
        setCount(0);
        index = 0;
        tick();
      }, startDelay);
    }

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(timerRef.current);
    };
  }, [active, fullText, speed, startDelay]);

  const parts: ReactNode[] = [];
  let remaining = active ? Math.min(count, fullText.length) : 0;

  for (let index = 0; index < segments.length; index += 1) {
    if (remaining <= 0) break;
    const segment = segments[index];
    const shown = segment.text.slice(0, remaining);
    remaining -= segment.text.length;
    if (shown) {
      parts.push(
        <span key={index} className={segment.className}>
          {shown}
        </span>,
      );
    }
  }

  const classes = ["tw", inline ? "tw--inline" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag className={classes} id={id}>
      <span className="tw__sizer">
        {fullText}
      </span>
      <span className="tw__live" aria-hidden="true">
        {parts}
        {cursor ? <span className="tw__cursor" /> : null}
      </span>
    </Tag>
  );
}
