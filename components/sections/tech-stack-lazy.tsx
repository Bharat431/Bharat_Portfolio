"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { scrollState } from "@/lib/scroll";

const TechStackParticles = dynamic(
  () => import("@/components/TechStackParticles"),
  {
    ssr: false,
    loading: () => <TechStackPlaceholder />,
  },
);

function TechStackPlaceholder() {
  return (
    <div className="tech-stack-lazy__placeholder" aria-hidden="true">
      <span>TOOLING VISUALISER / LOADING</span>
    </div>
  );
}

/**
 * The particle stage imports Three.js and renders 3,800 points every frame.
 * Defer its chunk and only mount it when the capabilities section approaches
 * the viewport (and the page has settled) so it never competes with the hero,
 * the project reveal, or a nav jump.
 */
export function TechStackLazy() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    if (shouldMount) return;

    const host = hostRef.current;
    if (!host) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShouldMount(true), 0);
      return () => window.clearTimeout(id);
    }

    let observer: IntersectionObserver | null = null;
    let retry: number | undefined;
    let cancelled = false;

    const tryMount = () => {
      if (cancelled) return;

      const current = hostRef.current;
      if (!current) return;

      const rect = current.getBoundingClientRect();
      const nearViewport =
        rect.bottom > -480 && rect.top < window.innerHeight + 480;

      // The jump flew past the section; keep observing for the way back.
      if (!nearViewport) return;

      // Never compile shaders in the middle of a smooth nav scroll.
      if (Math.abs(scrollState.velocity) > 0.75) {
        retry = window.setTimeout(tryMount, 140);
        return;
      }

      observer?.disconnect();
      setShouldMount(true);
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) tryMount();
      },
      { rootMargin: "480px 0px" },
    );

    observer.observe(host);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (retry) window.clearTimeout(retry);
    };
  }, [shouldMount]);

  useEffect(() => {
    if (!shouldMount) return;

    // The placeholder is shorter than the live visualiser. Let Lenis and the
    // ScrollTriggers re-measure once the real module has painted.
    const id = window.setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 160);

    return () => window.clearTimeout(id);
  }, [shouldMount]);

  return (
    <div ref={hostRef} className="tech-stack-lazy">
      {shouldMount ? <TechStackParticles /> : <TechStackPlaceholder />}
    </div>
  );
}
