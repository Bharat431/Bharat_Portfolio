"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SectionHeading } from "@/components/ui/section-heading";
import { useRole } from "@/components/providers/role-context";
import { profile, trajectory } from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";
import { scrollToTarget } from "@/lib/scroll";

gsap.registerPlugin(ScrollTrigger);

// 16 orbiting crimson particles around the expanding portal ring.
const PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  angle: (i / 16) * 360,
  size: i % 3 === 0 ? 6 : 3.5,
  radiusOffset: i % 2 === 0 ? 0 : 14,
}));

const MARQUEE_TEXT = "TRAJECTORY • SYSTEMS • MILESTONES • EXECUTION •";

export function Trajectory() {
  const sectionRef = useRef<HTMLElement>(null);
  const blackoutRef = useRef<HTMLDivElement>(null);
  const ringLayerRef = useRef<HTMLDivElement>(null);
  const ringWrapRef = useRef<HTMLDivElement>(null);
  const orbitGroupRef = useRef<HTMLDivElement>(null);
  const marqueeTrackRef = useRef<HTMLDivElement>(null);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);
  const { role } = useRole();
  const view = roleViewContent[getRoleView(role)];
  const isClient = getRoleView(role) === "client";


  useEffect(() => {
    const section = sectionRef.current;
    const blackout = blackoutRef.current;
    const ringLayer = ringLayerRef.current;
    const ringWrap = ringWrapRef.current;
    const orbitGroup = orbitGroupRef.current;
    if (!section || !blackout || !ringLayer || !ringWrap || !orbitGroup) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      gsap.set([blackout, ringLayer], { autoAlpha: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      // Continuous rotation for the orbiting crimson particles.
      const orbitTween = gsap.to(orbitGroup, {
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

      const applyRadius = (radius: number) => {
        // The radial mask and the ring both read this, so they stay locked.
        section.style.setProperty("--portal-r", `${radius}px`);
      };

      const resetToClosed = () => {
        activeTlRef.current?.kill();
        activeTlRef.current = null;
        applyRadius(0);
        gsap.set([blackout, ringLayer], { autoAlpha: 1 });
        gsap.set(".section-heading__title", { x: -48, autoAlpha: 0 });
        gsap.set(".section-heading__meta", { y: -32, autoAlpha: 0 });
        gsap.set(".section-heading__copy", { y: -32, autoAlpha: 0 });
        gsap.set(".journey-row", { y: 36, autoAlpha: 0 });
        gsap.set(".journey-aside > *", { x: 48, autoAlpha: 0 });
      };

      const playPortalTransition = () => {
        resetToClosed();

        const rect = section.getBoundingClientRect();
        const maxRadius = Math.hypot(rect.width, rect.height) * 0.62;
        const state = { radius: 0 };

        const tl = gsap.timeline({
          onComplete: () => {
            gsap.set([blackout, ringLayer], { autoAlpha: 0 });
            activeTlRef.current = null;
          },
        });

        activeTlRef.current = tl;

        // 1. Expand the section-scoped portal: solid #000000 outside,
        // clear full-brightness Trajectory content inside.
        tl.to(state, {
          radius: maxRadius,
          duration: 1.35,
          ease: "power3.inOut",
          onUpdate: () => applyRadius(state.radius),
        })
          .to(
            ringLayer,
            {
              autoAlpha: 0,
              duration: 0.35,
              ease: "power2.out",
            },
            "-=0.35",
          )
          // 2. Multi-directional content entrance after the iris opens.
          .to(
            ".section-heading__title",
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.7,
              ease: "power3.out",
            },
            "-=0.5",
          )
          .to(
            ".section-heading__meta, .section-heading__copy",
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.65,
              stagger: 0.04,
              ease: "power3.out",
            },
            "-=0.58",
          )
          .to(
            ".journey-aside > *",
            {
              x: 0,
              autoAlpha: 1,
              duration: 0.68,
              stagger: 0.1,
              ease: "power3.out",
            },
            "-=0.55",
          )
          .to(
            ".journey-row",
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.65,
              stagger: 0.09,
              ease: "power3.out",
            },
            "-=0.58",
          );
      };

      // Start closed so the first entry always plays from radius 0.
      resetToClosed();

      let playedForCurrentEntry = false;

      const enter = () => {
        if (playedForCurrentEntry) return;
        playedForCurrentEntry = true;
        playPortalTransition();
      };

      const leave = () => {
        playedForCurrentEntry = false;
        resetToClosed();
      };

      // Replays on every entry from above or below. `once` is intentionally
      // omitted so 04 TRAJECTORY can replay the portal each time.
      const scrollTrigger = ScrollTrigger.create({
        trigger: section,
        start: "top 72%",
        end: "bottom 20%",
        invalidateOnRefresh: true,
        onEnter: enter,
        onEnterBack: enter,
        onLeave: leave,
        onLeaveBack: leave,
      });

      // Crucial for refresh: if the page loads already inside Trajectory,
      // play immediately instead of waiting for the next scroll event.
      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight;
        if (rect.top < vh * 0.72 && rect.bottom > vh * 0.2) {
          enter();
        }
      }, 180);

      return () => {
        observer.disconnect();
        marqueeTween.kill();
        orbitTween.kill();
        activeTlRef.current?.kill();
        activeTlRef.current = null;
        scrollTrigger.kill();
        window.clearTimeout(refreshTimer);
      };
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="trajectory"
      className="section section--trajectory"
      data-parallax-scope
      style={{ "--portal-r": "0px" } as CSSProperties}
    >
      {/* Scoped ONLY to #trajectory: pure #000000 outside the circle. */}
      <div
        ref={blackoutRef}
        aria-hidden="true"
        className="about-portal-fx__blackout"
      />

      {/* Scoped ONLY to #trajectory: #E5484D ring + orbiting particles. */}
      <div
        ref={ringLayerRef}
        aria-hidden="true"
        className="about-portal-fx__ring-layer"
      >
        <div ref={ringWrapRef} className="about-portal-fx__ring">
          <div ref={orbitGroupRef} className="about-portal-fx__orbit">
            {PARTICLES.map((particle, index) => (
              <span
                key={index}
                className="about-portal-fx__particle"
                style={{
                  width: `${particle.size}px`,
                  height: `${particle.size}px`,
                  marginLeft: `${-particle.size / 2}px`,
                  marginTop: `${-particle.size / 2}px`,
                  transform: `rotate(${particle.angle}deg) translateX(calc(var(--portal-r) + ${particle.radiusOffset}px))`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="section__atmosphere" aria-hidden="true">
        <div className="section__glow section__glow--trajectory" />
      </div>

      <div
        className="section__ghost section__ghost--trajectory"
        aria-hidden="true"
      >
        JOURNEY / 04
      </div>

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
    </section>
  );
}
