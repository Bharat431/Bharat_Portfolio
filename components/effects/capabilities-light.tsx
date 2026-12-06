"use client";

import { useEffect, useRef } from "react";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const EASING = 0.16;

/**
 * Section-scoped cursor light.
 *
 * Paints CSS light layers from a smoothed pointer position. Bails out for
 * touch devices and reduced motion.
 */
export function SectionCursorLight({ selector }: { selector: string }) {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const section = layer?.closest<HTMLElement>(selector);
    if (!layer || !section) return;

    const pointerQuery = window.matchMedia(FINE_POINTER);
    const motionQuery = window.matchMedia(REDUCED_MOTION);
    if (!pointerQuery.matches || motionQuery.matches) return;

    const cards = Array.from(
      section.querySelectorAll<HTMLElement>(".cap-card, .contact-card"),
    );
    const panels = Array.from(
      section.querySelectorAll<HTMLElement>(".stack-panel"),
    );

    let frame = 0;
    let inside = false;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    const paint = () => {
      const sectionRect = section.getBoundingClientRect();

      section.style.setProperty("--mx", `${currentX.toFixed(1)}px`);
      section.style.setProperty("--my", `${currentY.toFixed(1)}px`);

      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty(
          "--card-mx",
          `${(currentX + sectionRect.left - rect.left).toFixed(1)}px`,
        );
        card.style.setProperty(
          "--card-my",
          `${(currentY + sectionRect.top - rect.top).toFixed(1)}px`,
        );
      }

      for (const panel of panels) {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty(
          "--panel-mx",
          `${(currentX + sectionRect.left - rect.left).toFixed(1)}px`,
        );
        panel.style.setProperty(
          "--panel-my",
          `${(currentY + sectionRect.top - rect.top).toFixed(1)}px`,
        );
      }
    };

    const tick = () => {
      currentX += (targetX - currentX) * EASING;
      currentY += (targetY - currentY) * EASING;
      paint();

      frame = inside ? window.requestAnimationFrame(tick) : 0;
    };

    const start = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const target = (clientX: number, clientY: number) => {
      const rect = section.getBoundingClientRect();
      targetX = clientX - rect.left;
      targetY = clientY - rect.top;
    };

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      inside = true;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      target(event.clientX, event.clientY);
      currentX = targetX;
      currentY = targetY;
      paint();
      section.style.setProperty("--light-opacity", "1");
      start();
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      if (!inside) {
        onEnter(event);
        return;
      }

      lastClientX = event.clientX;
      lastClientY = event.clientY;
      target(event.clientX, event.clientY);
      section.style.setProperty("--light-opacity", "1");
      start();
    };

    const onLeave = () => {
      inside = false;
      section.style.setProperty("--light-opacity", "0");
    };

    // While the page scrolls under a still cursor, keep the light under the
    // pointer until the section has actually moved away from it.
    const follow = () => {
      if (!inside) return;

      const rect = section.getBoundingClientRect();
      const x = lastClientX - rect.left;
      const y = lastClientY - rect.top;

      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        onLeave();
        return;
      }

      targetX = x;
      targetY = y;
    };

    section.addEventListener("pointerenter", onEnter);
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    section.addEventListener("pointercancel", onLeave);
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);

    return () => {
      section.removeEventListener("pointerenter", onEnter);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      section.removeEventListener("pointercancel", onLeave);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
      window.cancelAnimationFrame(frame);
      section.style.setProperty("--light-opacity", "0");
    };
  }, [selector]);

  return <div className="cap-cursor-light" ref={layerRef} aria-hidden="true" />;
}

export const CapabilitiesLight = SectionCursorLight;