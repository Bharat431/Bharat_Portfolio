"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { registerLenis, scrollState } from "@/lib/scroll";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      const sync = () => {
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        scrollState.y = window.scrollY;
        scrollState.progress = window.scrollY / max;
        scrollState.velocity = 0;
      };

      sync();
      window.addEventListener("scroll", sync, { passive: true });
      window.addEventListener("resize", sync);

      return () => {
        window.removeEventListener("scroll", sync);
        window.removeEventListener("resize", sync);
        registerLenis(null);
      };
    }

    const lenis = new Lenis({
      autoRaf: false,
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.2,
      syncTouch: false,
      anchors: false,
    });

    registerLenis(lenis);

    const onScroll = () => {
      scrollState.y = lenis.scroll;
      scrollState.progress = lenis.progress;
      scrollState.velocity = lenis.velocity;
      ScrollTrigger.update();
    };

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };

    lenis.on("scroll", onScroll);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };

    const onResize = () => refresh();
    const onLoad = () => refresh();

    window.addEventListener("resize", onResize);
    window.addEventListener("load", onLoad);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    ScrollTrigger.refresh();

    return () => {
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(raf);
      lenis.destroy();
      registerLenis(null);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onLoad);
      document.documentElement.classList.remove("lenis-stopped");
    };
  }, []);

  return <>{children}</>;
}
