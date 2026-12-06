"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRole } from "@/components/providers/role-context";

/**
 * Every scroll-linked animation lives inside one gsap.context so React
 * StrictMode's double mount cannot duplicate triggers.
 */
export function ScrollChoreography() {
  const { introComplete } = useRole();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Tap/click pop support for touch and pointer users (hover handles desktop).
    const popSelector = [
      ".cap-card",
      ".journey-row",
      ".now-card",
      ".fact-card",
      ".hero__role-label",
      ".hero__brief-copy",
      ".hero__eyebrow",
      ".hero__name",
    ].join(", ");

    const clearPop = (except?: Element | null) => {
      document
        .querySelectorAll<HTMLElement>(".is-pop-active[data-pop-active]")
        .forEach((el) => {
          if (el !== except) {
            el.classList.remove("is-pop-active");
            delete el.dataset.popActive;
          }
        });
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const el = target?.closest<HTMLElement>(popSelector);
      if (!el) {
        clearPop();
        return;
      }
      if (el.classList.contains("is-pop-active")) {
        el.classList.remove("is-pop-active");
        delete el.dataset.popActive;
        return;
      }
      clearPop(el);
      el.dataset.popActive = "true";
      el.classList.add("is-pop-active");
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });

    const ctx = gsap.context(() => {
      if (reduced) {
        document.documentElement.dataset.scrollTriggers = "0";
        return;
      }

      // Scroll progress hairline.
      const progress = document.querySelector<HTMLElement>(
        "[data-scroll-progress]",
      );
      if (progress) {
        gsap.to(progress, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            start: 0,
            end: "max",
            scrub: 0.35,
          },
        });
      }

      // Hero entrance runs only after the role gate has chosen a view, so the
      // timeline is never competing with the intro overlay.
      if (introComplete) {
        const heroLines = gsap.utils.toArray<HTMLElement>("[data-hero-line]");
        const heroFades = gsap.utils.toArray<HTMLElement>("[data-hero-fade]");
        const heroAside = gsap.utils.toArray<HTMLElement>("[data-hero-aside]");

        const intro = gsap.timeline({
          defaults: { ease: "power3.out" },
          delay: 0.15,
          onComplete: () => {
            gsap.set([...heroLines, ...heroFades, ...heroAside], {
              clearProps: "transform,opacity,visibility",
            });
          },
        });

        if (heroLines.length) {
          intro.from(
            heroLines,
            { yPercent: 115, duration: 1.15, stagger: 0.09 },
            0,
          );
        }
        if (heroFades.length) {
          intro.from(
            heroFades,
            { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.075 },
            0.3,
          );
        }
        if (heroAside.length) {
          intro.from(
            heroAside,
            { y: 18, autoAlpha: 0, duration: 0.85, stagger: 0.07 },
            0.5,
          );
        }

        // Hero layered parallax: background, atmosphere, PORTFOLIO watermark
        // and portrait drift downward at different rates as the hero leaves.
        gsap.utils.toArray<HTMLElement>("[data-hero-parallax]").forEach((layer) => {
          const depth = Number.parseFloat(layer.dataset.depth ?? "0.1");
          gsap.fromTo(
            layer,
            { yPercent: 0 },
            {
              yPercent: Math.min(Math.max(depth, 0), 0.7) * 100,
              ease: "none",
              scrollTrigger: {
                trigger: "#top",
                start: "top top",
                end: "bottom top",
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      }

      // Section entrances, batched per group so cards stagger.
      gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-reveal]");
        if (!items.length) return;

        gsap.from(items, {
          y: 34,
          autoAlpha: 0,
          duration: 0.95,
          ease: "power3.out",
          stagger: 0.075,
          clearProps: "transform,opacity,visibility",
          scrollTrigger: {
            trigger: group,
            start: "top 84%",
            once: true,
          },
        });
      });

      // Rules / hairline draws.
      gsap.utils.toArray<HTMLElement>("[data-line-draw]").forEach((line) => {
        gsap.from(line, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: line,
            start: "top 92%",
            once: true,
          },
        });
      });

      // Multi-depth parallax starting after the hero section. Each layer declares its own speed.
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((layer) => {
        if (layer.closest("#top")) return;
        const speed = Number.parseFloat(layer.dataset.speed ?? "0.12");
        const amount = Math.min(Math.max(speed, -0.35), 0.35) * 100;
        const scope =
          layer.closest<HTMLElement>("[data-parallax-scope]") ??
          layer.closest<HTMLElement>("section") ??
          layer;

        gsap.fromTo(
          layer,
          { yPercent: -amount },
          {
            yPercent: amount,
            ease: "none",
            scrollTrigger: {
              trigger: scope,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      ScrollTrigger.refresh();

      // Exposed for automated verification so duplicate triggers are visible.
      document.documentElement.dataset.scrollTriggers = String(
        ScrollTrigger.getAll().length,
      );
    });

    const refresh = () => ScrollTrigger.refresh();
    // Intro gate unlocks scroll after the warp; refresh after it settles.
    const timers = [120, 450, 1200, 2200].map((ms) => window.setTimeout(refresh, ms));
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      clearPop();
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, [introComplete]);

  return null;
}
