"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SectionHeading } from "@/components/ui/section-heading";
import { useRole } from "@/components/providers/role-context";
import { profile, trajectory } from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";
import { scrollToTarget } from "@/lib/scroll";

// 16 orbiting crimson particles around the expanding portal ring.
const PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  angle: (i / 16) * 360,
  size: i % 3 === 0 ? 6 : 3.5,
  radiusOffset: i % 2 === 0 ? 0 : 14,
}));

const MARQUEE_TEXT = "TRAJECTORY • SYSTEMS • MILESTONES • EXECUTION •";

export function Trajectory() {
  const sectionRef = useRef<HTMLElement>(null);
  const { role } = useRole();
  const view = roleViewContent[getRoleView(role)];
  const isClient = getRoleView(role) === "client";
  const portalMaskRef = useRef<HTMLDivElement>(null);
  const portalBackdropRef = useRef<HTMLDivElement>(null);
  const irisOverlayRef = useRef<HTMLDivElement>(null);
  const irisRingRef = useRef<HTMLDivElement>(null);
  const orbitGroupRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Continuous rotation for the orbiting crimson particles.
      const orbitTween = gsap.to(orbitGroupRef.current, {
        rotation: 360,
        duration: 6.5,
        repeat: -1,
        ease: "none",
      });

      // Seamless left-to-right blurred background typography.
      const marqueeTween = gsap.fromTo(
        marqueeTrackRef.current,
        { xPercent: -50 },
        {
          xPercent: 0,
          duration: 32,
          repeat: -1,
          ease: "none",
          paused: true,
        },
      );

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) marqueeTween.play();
          else marqueeTween.pause();
        },
        { rootMargin: "150px" },
      );
      observer.observe(section);

      const setHiddenState = () => {
        gsap.set(portalMaskRef.current, {
          clipPath: "circle(0% at 50% 50%)",
          webkitClipPath: "circle(0% at 50% 50%)",
        });
        // Black page underneath: the circle opens out of this surface.
        gsap.set(portalBackdropRef.current, { autoAlpha: 1 });
        gsap.set(irisOverlayRef.current, { autoAlpha: 0 });
        gsap.set(irisRingRef.current, { scale: 0.08, autoAlpha: 1 });
        gsap.set(".section-heading__title", { x: -48, autoAlpha: 0 });
        gsap.set(".section-heading__meta", { y: -32, autoAlpha: 0 });
        gsap.set(".section-heading__copy", { y: -32, autoAlpha: 0 });
        gsap.set(".journey-row", { y: 36, autoAlpha: 0 });
        gsap.set(".journey-aside > *", { x: 48, autoAlpha: 0 });
      };

      const setVisibleState = () => {
        gsap.set(portalMaskRef.current, { clearProps: "clipPath,webkitClipPath" });
        gsap.set(portalBackdropRef.current, { autoAlpha: 0 });
        gsap.set(irisOverlayRef.current, { autoAlpha: 0 });
        gsap.set(irisRingRef.current, { scale: 0.08, autoAlpha: 1 });
        gsap.set(
          [
            ".section-heading__title",
            ".section-heading__meta",
            ".section-heading__copy",
            ".journey-row",
            ".journey-aside > *",
          ],
          { clearProps: "x,y,opacity,visibility,transform" },
        );
      };

      // Master portal + multi-directional entrance timeline.
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => {
          gsap.set(irisOverlayRef.current, { autoAlpha: 0 });
          gsap.set(portalBackdropRef.current, { autoAlpha: 0 });
          gsap.set(portalMaskRef.current, { clearProps: "clipPath,webkitClipPath" });
        },
      });

      // 1. Portal iris opens while the glowing ring + particles expand in sync.
      tl.set(irisOverlayRef.current, { autoAlpha: 1 })
        .to(portalMaskRef.current, {
          clipPath: "circle(160% at 50% 50%)",
          webkitClipPath: "circle(160% at 50% 50%)",
          duration: 1.35,
          ease: "power3.inOut",
        })
        .to(
          portalBackdropRef.current,
          { autoAlpha: 0, duration: 1.35, ease: "power3.inOut" },
          "<",
        )
        .to(
          irisRingRef.current,
          { scale: 4.4, duration: 1.35, ease: "power3.inOut" },
          "<",
        )
        .to(
          irisRingRef.current,
          { autoAlpha: 0, duration: 0.45, ease: "power2.out" },
          "-=0.45",
        )
        // 2. Heading/title from left.
        .to(
          ".section-heading__title",
          { x: 0, autoAlpha: 1, duration: 0.72, ease: "power3.out", clearProps: "transform,opacity,visibility" },
          "-=0.45",
        )
        // 3. Intro/summary from top.
        .to(
          ".section-heading__meta, .section-heading__copy",
          { y: 0, autoAlpha: 1, duration: 0.68, stagger: 0.06, ease: "power3.out", clearProps: "transform,opacity,visibility" },
          "-=0.58",
        )
        // 4. Side cards from right.
        .to(
          ".journey-aside > *",
          { x: 0, autoAlpha: 1, duration: 0.7, stagger: 0.1, ease: "power3.out", clearProps: "transform,opacity,visibility" },
          "-=0.55",
        )
        // 5. Timeline rows from bottom.
        .to(
          ".journey-row",
          { y: 0, autoAlpha: 1, duration: 0.68, stagger: 0.09, ease: "power3.out", clearProps: "transform,opacity,visibility" },
          "-=0.6",
        );

      const playReveal = () => {
        tl.pause(0);
        setHiddenState();
        tl.play(0);
      };

      const st = ScrollTrigger.create({
        trigger: section,
        start: "top 72%",
        end: "bottom 15%",
        invalidateOnRefresh: true,
        onEnter: playReveal,
        onEnterBack: playReveal,
        onLeave: () => {
          tl.pause(0);
          setVisibleState();
        },
        onLeaveBack: () => {
          tl.pause(0);
          setVisibleState();
        },
      });

      const syncToPosition = () => {
        const rect = section.getBoundingClientRect();
        const inView =
          rect.top < window.innerHeight * 0.72 && rect.bottom > window.innerHeight * 0.15;
        if (inView) {
          playReveal();
        } else {
          setVisibleState();
        }
      };

      // Refresh after layout settles (seams/fonts above can shift layout).
      const refresh = () => {
        ScrollTrigger.refresh();
        syncToPosition();
      };
      const refreshTimer = window.setTimeout(refresh, 400);
      const refreshTimer2 = window.setTimeout(refresh, 900);
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh).catch(() => undefined);

      const handleAboutClick = (event: Event) => {
        const target = event.target as HTMLElement | null;
        const anchor = target?.closest?.('a[href="#about"]');
        if (!anchor) return;
        window.setTimeout(() => ScrollTrigger.refresh(), 120);
        window.setTimeout(() => ScrollTrigger.refresh(), 500);
      };
      document.addEventListener("click", handleAboutClick);

      // Initial state: visible by default, then play if already in view.
      setVisibleState();
      syncToPosition();

      return () => {
        window.clearTimeout(refreshTimer);
        window.clearTimeout(refreshTimer2);
        window.removeEventListener("load", refresh);
        observer.disconnect();
        st.kill();
        marqueeTween.kill();
        orbitTween.kill();
        document.removeEventListener("click", handleAboutClick);
      };
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="section section--trajectory"
      data-parallax-scope
    >
      {/* Portal iris ring + orbiting crimson particles (inside #about, not fixed) */}
      <div
        ref={irisOverlayRef}
        className="about-portal"
        aria-hidden="true"
      >
        <div ref={irisRingRef} className="about-portal__ring">
          <div ref={orbitGroupRef} className="about-portal__orbit">
            {PARTICLES.map((particle, index) => (
              <span
                key={index}
                className="about-portal__particle"
                style={{
                  width: `${particle.size}px`,
                  height: `${particle.size}px`,
                  marginLeft: `${-particle.size / 2}px`,
                  marginTop: `${-particle.size / 2}px`,
                  transform: `rotate(${particle.angle}deg) translateX(calc(var(--portal-size) / 2 + ${particle.radiusOffset}px))`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Black surface that the circular portal reveals from. */}
      <div
        ref={portalBackdropRef}
        className="about-portal-backdrop"
        aria-hidden="true"
      />

      <div className="section__atmosphere" aria-hidden="true">
        <div className="section__glow section__glow--trajectory" />
      </div>

      <div
        className="section__ghost section__ghost--trajectory"
        aria-hidden="true"
      >
        JOURNEY / 04
      </div>

      <div ref={portalMaskRef} className="about-portal-mask">
        <div className="container-x">
          {/* Continuous blurred background typography */}
          <div className="about-marquee" aria-hidden="true">
            <div ref={marqueeTrackRef} className="about-marquee__track">
              <span className="about-marquee__item">{MARQUEE_TEXT}</span>
              <span className="about-marquee__item" aria-hidden="true">
                {MARQUEE_TEXT}
              </span>
            </div>
          </div>

          <div className="about-content">
            <SectionHeading
              index="04"
              label="TRAJECTORY"
              aside="ACADEMIC / APPLIED / SHIPPED"
              reveal={false}
              title={
                <>
                  Engineering foundation,
                  <br />
                  <span className="text-accent">applied</span> ambition.
                </>
              }
              description="A computer engineering base, sharpened by building the systems I wanted to see exist: agent workflows, automation pipelines, and full-stack tools with real operational edges."
            />

            <div className="journey-grid">
              <div className="journey">
                {trajectory.map((item, index) => {
                  const isLast = index === trajectory.length - 1;
                  const title = isLast && isClient ? "Available for freelance projects" : item.title;
                  const copy = isLast && isClient
                    ? "Open to freelance work with founders, businesses, and creators who need a custom website, web app, or AI automation built with care."
                    : item.copy;
                  return (
                  <article
                    className="journey-row"
                    key={item.marker}
                  >
                    <div className="journey-row__marker">
                      <span className="journey-row__index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className="journey-row__dot"
                        aria-hidden="true"
                      />
                      <span
                        className="journey-row__line"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="journey-row__body">
                      <span className="journey-row__tag">{item.marker}</span>
                      <h3>{title}</h3>
                      <p>{copy}</p>
                    </div>
                  </article>
                  );
                })}
              </div>

              <aside className="journey-aside">
                <div className="now-card">
                  <div className="now-card__head">
                    <span className="status-pill status-pill--small">
                      <span
                        className="status-pill__dot"
                        aria-hidden="true"
                      />
                      {view.statusPill}
                    </span>
                    <span className="now-card__code">{view.statusCode}</span>
                  </div>
                  <h3>
                    {view.statusHeading[0]}
                    <br />
                    {view.statusHeading[1]}
                  </h3>
                  <p>{view.statusCopy}</p>
                  <ul className="now-card__focus">
                    {view.statusFocus.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <a
                    href={view.statusLinkHref}
                    target={view.statusLinkHref.startsWith("http") ? "_blank" : undefined}
                    rel={view.statusLinkHref.startsWith("http") ? "noreferrer noopener" : undefined}
                    className="now-card__link"
                    onClick={(event) => {
                      if (!view.statusLinkHref.startsWith("#")) return;
                      event.preventDefault();
                      scrollToTarget(view.statusLinkHref, { offset: -78 });
                    }}
                  >
                    <span>{view.statusLinkLabel}</span>
                    <ArrowUpRight size={16} strokeWidth={1.5} />
                  </a>
                </div>

                <div className="fact-card">
                  <span className="fact-card__label">EDUCATION</span>
                  <strong>B.Tech</strong>
                  <p>Information Technology / Computer Engineering</p>
                  <span className="fact-card__foot">
                    FOUNDATION / ENGINEERING
                  </span>
                </div>

                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="fact-card fact-card--link"
                >
                  <span className="fact-card__label">LINKEDIN</span>
                  <span className="fact-card__link-row">
                    <Linkedin size={17} strokeWidth={1.4} />
                    <strong>in/bharat-more22</strong>
                    <ArrowUpRight size={15} strokeWidth={1.5} />
                  </span>
                  <span className="fact-card__foot">OPEN PROFILE / NETWORK</span>
                </a>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
