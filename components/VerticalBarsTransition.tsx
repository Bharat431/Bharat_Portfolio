"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

const BAR_COUNT = 16;
const BAR_FILL = "#c7dd07";
const INK = "#000000";

type VerticalBarsTransitionProps = {
  /** Increment (or pass a unique key) whenever a role is selected. */
  triggerKey: number;
  /** "Client" | "Recruiter" | "Developer" — used for the overlay subtitle. */
  selectedRole?: string;
  welcomeName?: string;
  /** Fired while the bars fully cover the viewport, before the reveal. */
  onCovered?: (role: string) => void;
  onComplete?: () => void;
};

export function VerticalBarsTransition({
  triggerKey,
  selectedRole = "",
  welcomeName = "WELCOME",
  onCovered,
  onComplete,
}: VerticalBarsTransitionProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const barsRef = useRef<Array<HTMLDivElement | null>>([]);
  const textWrapRef = useRef<HTMLDivElement>(null);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    if (!triggerKey) return;
    if (isAnimatingRef.current) return;

    const overlay = overlayRef.current;
    const bars = barsRef.current.filter(
      (bar): bar is HTMLDivElement => Boolean(bar),
    );
    const textWrap = textWrapRef.current;
    if (!overlay || bars.length === 0 || !textWrap) return;

    // Reduced motion: swap the role immediately, without the cover animation.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      isAnimatingRef.current = true;
      onCovered?.(selectedRole);
      isAnimatingRef.current = false;
      onComplete?.();
      return;
    }

    isAnimatingRef.current = true;

    const ctx = gsap.context(() => {
      gsap.set(overlay, { autoAlpha: 1, pointerEvents: "auto" });
      gsap.set(bars, { yPercent: 0 });
      gsap.set(textWrap, { autoAlpha: 0, y: 18 });

      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set(overlay, { autoAlpha: 0, pointerEvents: "none" });
          isAnimatingRef.current = false;
          onComplete?.();
        },
      });

      // Swap the active role right as the bars cover the viewport.
      timeline
        .call(() => onCovered?.(selectedRole))
        .to(textWrap, {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
        })
        .to({}, { duration: 0.45 })
        .to(textWrap, {
          autoAlpha: 0,
          y: -24,
          duration: 0.32,
          ease: "power3.in",
        })
        .to(
          bars,
          {
            yPercent: -100,
            duration: 1.2,
            stagger: 0.04,
            ease: "power2.inOut",
          },
          "-=0.12",
        );
    }, overlayRef);

    return () => {
      ctx.revert();
      isAnimatingRef.current = false;
    };
    // The animation is intentionally keyed only by triggerKey; role/callbacks
    // belong to the render that produced the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerKey]);

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      data-vertical-bars
      className="invisible pointer-events-none fixed inset-0 z-[9999] select-none overflow-hidden opacity-0"
    >
      <div className="flex h-full w-full">
        {Array.from({ length: BAR_COUNT }).map((_, index) => (
          <div
            key={index}
            ref={(element) => {
              barsRef.current[index] = element;
            }}
            className="relative h-full min-w-0 flex-1 will-change-transform"
            style={{
              background: BAR_FILL,
              marginLeft: index === 0 ? undefined : "-1px",
            }}
          >
            <span
              className="absolute inset-x-0 bottom-0 h-[2px] opacity-60"
              style={{ backgroundColor: INK }}
            />
          </div>
        ))}
      </div>

      <div
        ref={textWrapRef}
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center will-change-transform"
      >
        {selectedRole ? (
          <span
            className="mb-4 text-base tracking-[0.28em] uppercase sm:text-lg md:text-xl"
            style={{ color: INK, fontFamily: "var(--mono)" }}
          >
            {selectedRole} VIEW
          </span>
        ) : null}
        <h2
          className="text-5xl font-bold tracking-[0.14em] uppercase sm:text-7xl md:text-8xl lg:text-9xl"
          style={{
            fontFamily: "var(--display)",
            fontWeight: 400,
            color: INK,
            textShadow: "0 2px 40px rgba(120, 90, 0, 0.28)",
          }}
        >
          {welcomeName}
        </h2>
        <div
          className="mt-4 h-px w-16"
          style={{ backgroundColor: INK }}
        />
      </div>
    </div>
  );
}

export default VerticalBarsTransition;
