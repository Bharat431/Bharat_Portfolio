"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { gsap } from "gsap";
import { useRole } from "@/components/providers/role-context";
import { Typewriter } from "@/components/intro/typewriter";
import { roleOptions, type Role } from "@/lib/roles";
import { scrollToTarget, startScroll, stopScroll } from "@/lib/scroll";

type Phase = "loading" | "gate" | "reveal" | "done";

// Client card is shown first in the gate; the switcher keeps its own order.
const gateRoleOptions = [
  ...roleOptions.filter((option) => option.id === "client"),
  ...roleOptions.filter((option) => option.id !== "client"),
];

export function ExperienceGate() {
  const { completeIntro } = useRole();
  const [phase, setPhase] = useState<Phase>("loading");

  const rootRef = useRef<HTMLDivElement>(null);
  const preloaderRef = useRef<HTMLDivElement>(null);
  const progressTextRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const revealStartedRef = useRef(false);

  const renderProgress = useCallback((value: number) => {
    const rounded = Math.round(value);
    if (progressTextRef.current) {
      progressTextRef.current.textContent = String(rounded).padStart(3, "0");
    }
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${value / 100})`;
      progressBarRef.current.setAttribute("aria-valuenow", String(rounded));
    }
    if (rootRef.current) rootRef.current.dataset.progress = String(rounded);
  }, []);

  // Boot the preloader and lock scrolling while it runs.
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const preloader = preloaderRef.current;

    stopScroll();
    document.documentElement.classList.add("intro-locked");
    document.body.style.overflow = "hidden";

    renderProgress(0);

    const counter = { value: 0 };
    let gateTimer = 0;

    const advanceToGate = () => {
      if (reduced || !preloader) {
        setPhase("gate");
        return;
      }

      gsap.to(preloader, {
        autoAlpha: 0,
        y: -22,
        filter: "blur(7px)",
        duration: 0.55,
        ease: "power2.inOut",
        onComplete: () => setPhase("gate"),
      });
    };

    const tween = gsap.to(counter, {
      value: 100,
      duration: reduced ? 0.15 : 2.05,
      ease: "power2.inOut",
      onUpdate: () => renderProgress(counter.value),
      onComplete: () => {
        renderProgress(100);
        gateTimer = window.setTimeout(advanceToGate, reduced ? 0 : 240);
      },
    });

    return () => {
      tween.kill();
      window.clearTimeout(gateTimer);
      if (preloader) gsap.killTweensOf(preloader);
      document.documentElement.classList.remove("intro-locked");
      document.body.style.overflow = "";
      startScroll();
    };
  }, [renderProgress]);

  // Animate the welcome gate into place.
  useEffect(() => {
    if (phase !== "gate") return;

    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let focusTimer = 0;

    const ctx = gsap.context(() => {
      if (reduced) return;

      const copy = root.querySelectorAll<HTMLElement>(".intro-gate__copy > *");
      const cards = root.querySelectorAll<HTMLElement>(".intro-role-card");
      const aside = root.querySelector<HTMLElement>(".intro-gate__aside");

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(copy, { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.06 }, 0.08)
        .from(
          cards,
          {
            y: 28,
            autoAlpha: 0,
            duration: 0.65,
            stagger: 0.08,
            clearProps: "transform,opacity,visibility",
          },
          0.2,
        );

      if (aside) {
        tl.from(aside, { autoAlpha: 0, x: 14, duration: 0.6 }, 0.46);
      }
    }, root);

    // Focus the dialog shell rather than a card, so no card starts in its
    // hover/focus state. Keyboard users still get the effect when tabbing.
    focusTimer = window.setTimeout(
      () => root.focus({ preventScroll: true }),
      reduced ? 30 : 520,
    );

    return () => {
      ctx.revert();
      window.clearTimeout(focusTimer);
    };
  }, [phase]);

  // Release scroll only once the warp has fully cleared the viewport.
  useEffect(() => {
    if (phase !== "done") return;

    document.documentElement.classList.remove("intro-locked");
    document.body.style.overflow = "";
    startScroll();

    const frame = window.requestAnimationFrame(() => {
      scrollToTarget(0, { immediate: true });
      const content = document.getElementById("content");
      content?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  // GSAP warp out into the portfolio.
  useEffect(() => {
    if (phase !== "reveal") return;

    const root = rootRef.current;
    if (!root || revealStartedRef.current) return;
    revealStartedRef.current = true;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduced) {
      gsap.to(root, {
        autoAlpha: 0,
        duration: 0.18,
        onComplete: () => setPhase("done"),
      });
      return;
    }

    const copy = root.querySelectorAll<HTMLElement>(".intro-gate__copy > *");
    const cards = root.querySelectorAll<HTMLElement>(".intro-role-card");
    const flash = root.querySelector<HTMLElement>(".experience-gate__flash");

    const tl = gsap.timeline({
      onComplete: () => setPhase("done"),
    });

    tl.to(
      copy,
      { y: -24, autoAlpha: 0, duration: 0.42, stagger: 0.035, ease: "power2.in" },
      0,
    )
      .to(
        cards,
        {
          y: -18,
          autoAlpha: 0,
          duration: 0.42,
          stagger: 0.045,
          ease: "power2.in",
        },
        0,
      );

    tl.to(
      root,
      { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "power3.inOut" },
      0.3,
    );

    if (flash) {
      tl.fromTo(
        flash,
        { autoAlpha: 0 },
        { autoAlpha: 0.85, duration: 0.14, yoyo: true, repeat: 1 },
        0.26,
      );
    }

    return () => {
      tl.kill();
    };
  }, [phase]);

  const chooseRole = useCallback(
    (role: Role) => {
      if (phase !== "gate") return;
      completeIntro(role);
      setPhase("reveal");
    },
    [completeIntro, phase],
  );

  if (phase === "done") return null;

  const gateVisible = phase !== "loading";

  return (
    <div
      ref={rootRef}
      className={`experience-gate ${gateVisible ? "is-gate" : "is-loading"} ${
        phase === "reveal" ? "is-revealing" : ""
      }`}
      data-experience-gate
      data-phase={phase}
      role="dialog"
      aria-modal="true"
      aria-label="Choose how you want to view Bharat More's portfolio"
      tabIndex={-1}
    >
      <div className="experience-gate__scrim" aria-hidden="true" />
      <div className="experience-gate__grid" aria-hidden="true" />
      <div className="experience-gate__flash" aria-hidden="true" />
      <div className="experience-gate__corners" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      {phase === "loading" ? (
        <div className="intro-preloader" ref={preloaderRef}>
          <div className="intro-preloader__grid" aria-hidden="true" />
          <div className="intro-preloader__inner">
            <div className="intro-preloader__brand">
              <span className="intro-preloader__mark">
                BM<span>.</span>
              </span>
              <span className="intro-preloader__brand-meta">
                <Typewriter
                  inline
                  segments={[{ text: "PORTFOLIO / 2026" }]}
                  speed={16}
                  startDelay={120}
                  cursor={false}
                />
              </span>
            </div>

            <div className="intro-preloader__center">
              <span className="intro-preloader__kicker">
                <span className="intro-preloader__pulse" aria-hidden="true" />
                <Typewriter
                  inline
                  segments={[{ text: "INITIALISING EXPERIENCE" }]}
                  speed={18}
                  startDelay={200}
                  cursor={false}
                />
              </span>

              <div className="intro-preloader__count" aria-live="polite">
                <span ref={progressTextRef}>000</span>
                <i>%</i>
              </div>

              <div
                className="intro-preloader__bar"
                role="progressbar"
                aria-label="Loading portfolio"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={0}
              >
                <span ref={progressBarRef} />
              </div>

              <span className="intro-preloader__status">
                <Typewriter
                  inline
                  segments={[
                    { text: "LOADING SHADERS" },
                    { text: "/", className: "intro-preloader__sep" },
                    { text: "ASSETS" },
                    { text: "/", className: "intro-preloader__sep" },
                    { text: "ROLE VIEW" },
                  ]}
                  speed={14}
                  startDelay={340}
                  cursor={false}
                />
              </span>
            </div>

            <div className="intro-preloader__foot">
              <Typewriter
                inline
                segments={[{ text: "BHARAT MORE" }]}
                speed={14}
                startDelay={180}
                cursor={false}
              />
              <Typewriter
                inline
                segments={[{ text: "AI Ã— FULL-STACK" }]}
                speed={14}
                startDelay={260}
                cursor={false}
              />
              <Typewriter
                inline
                segments={[{ text: "MMXXVI" }]}
                speed={14}
                startDelay={340}
                cursor={false}
              />
            </div>
          </div>
        </div>
      ) : null}

      {gateVisible ? (
        <div className="intro-gate">
          <div className="intro-gate__term" aria-hidden="true">
            <span className="intro-gate__term-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="intro-gate__term-title">
              bharat@portfolio:~$ ./access --lens
            </span>
            <span className="intro-gate__term-status">ONLINE</span>
          </div>

          <div className="intro-gate__inner">
            <div className="intro-gate__copy">
              <p className="eyebrow intro-gate__eyebrow">
                <Typewriter
                  segments={[
                    { text: "ACCESS //", className: "eyebrow__mark" },
                    { text: " CHOOSE A LENS" },
                  ]}
                  speed={24}
                  startDelay={140}
                  cursor={false}
                />
              </p>

              <h2 className="intro-gate__title" id="intro-gate-title">
                <Typewriter
                  segments={[
                    { text: "Hii, I'm " },
                    { text: "Bharat", className: "intro-gate__title-name" },
                  ]}
                  speed={56}
                  startDelay={320}
                />
              </h2>

              <p className="intro-gate__question">
                <Typewriter
                  segments={[{ text: "Who wants to see my profile?" }]}
                  speed={24}
                  startDelay={760}
                />
              </p>

              <p className="intro-gate__lede">
                <Typewriter
                  segments={[
                    {
                      text: "Pick the view that matches why you are here. I will surface the work, proof, and context that matter most â€” then you can switch lenses any time from the navbar.",
                    },
                  ]}
                  speed={9}
                  startDelay={1080}
                  cursor={false}
                />
              </p>

                            <div className="intro-gate__aside">
                <Typewriter
                  as="span"
                  className="intro-gate__aside-label"
                  segments={[{ text: "CURRENTLY AVAILABLE FOR" }]}
                  speed={10}
                  startDelay={1620}
                  cursor={false}
                />
                <Typewriter
                  as="span"
                  segments={[{ text: "AI & full-stack engineering roles" }]}
                  speed={10}
                  startDelay={1780}
                  cursor={false}
                />
                <Typewriter
                  as="span"
                  segments={[{ text: "Freelance web & automation projects" }]}
                  speed={10}
                  startDelay={1930}
                  cursor={false}
                />
                <Typewriter
                  as="span"
                  className="intro-gate__aside-note"
                  segments={[{ text: "B.Tech — IT / Computer Engineering" }]}
                  speed={10}
                  startDelay={2080}
                  cursor={false}
                />
              </div>
            </div>

            <div className="intro-gate__cards" role="group" aria-label="Portfolio views">
              {gateRoleOptions.map((option, index) => {
                const baseDelay = 860 + index * 240;

                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`intro-role-card intro-role-card--${option.id}`}
                    data-role-card={option.id}
                    onClick={() => chooseRole(option.id)}
                    aria-label={`${option.label} view â€” ${option.focusLabel}`}
                  >
                    <span className="intro-role-card__grid" aria-hidden="true" />

                    <span className="intro-role-card__top">
                      <Typewriter
                        inline
                        className="intro-role-card__meta"
                        segments={[
                          {
                            text: `0${index + 1}`,
                            className: "intro-role-card__index",
                          },
                          { text: " // " },
                          {
                            text: option.kicker,
                            className: "intro-role-card__kicker",
                          },
                        ]}
                        speed={14}
                        startDelay={baseDelay}
                        cursor={false}
                      />
                      <ArrowRight
                        size={16}
                        strokeWidth={1.6}
                        className="intro-role-card__arrow"
                      />
                    </span>

                    <Typewriter
                      className="intro-role-card__title"
                      segments={[
                        { text: "> ", className: "intro-role-card__prompt" },
                        { text: option.label },
                      ]}
                      speed={28}
                      startDelay={baseDelay + 150}
                      cursor={false}
                    />
                    <Typewriter
                      className="intro-role-card__copy"
                      segments={[{ text: option.cardCopy }]}
                      speed={6}
                      startDelay={baseDelay + 320}
                      cursor={false}
                    />

                    <span className="intro-role-card__bullets">
                      {option.bullets.map((bullet, bulletIndex) => (
                        <span key={bullet}>
                          <i aria-hidden="true" />
                          <Typewriter
                            inline
                            className="intro-role-card__bullet-text"
                            segments={[{ text: bullet }]}
                            speed={5}
                            startDelay={baseDelay + 560 + bulletIndex * 90}
                            cursor={false}
                          />
                        </span>
                      ))}
                    </span>

                    <span className="intro-role-card__foot">
                      <Typewriter
                        inline
                        segments={[{ text: option.focusLabel }]}
                        speed={8}
                        startDelay={baseDelay + 820}
                        cursor={false}
                      />
                      <Typewriter
                        inline
                        className="intro-role-card__enter"
                        segments={[{ text: "ENTER â†’" }]}
                        speed={8}
                        startDelay={baseDelay + 880}
                        cursor={false}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="intro-gate__footer">
            <Typewriter
              inline
              segments={[{ text: "BHARAT MORE / PORTFOLIO" }]}
              speed={8}
              startDelay={2440}
              cursor={false}
            />
            <Typewriter
              inline
              segments={[{ text: "SELECT A ROLE TO ENTER" }]}
              speed={8}
              startDelay={2520}
              cursor={false}
            />
            <Typewriter
              inline
              segments={[{ text: "01 â€” 03" }]}
              speed={8}
              startDelay={2600}
              cursor={false}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
