"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Linkedin } from "lucide-react";
import { gsap } from "gsap";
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

    // Keep the iris centred on the section heading instead of the section
    // midpoint. On phones the section is ~2x the viewport tall, so a 50%/50%
    // origin put the expanding circle entirely below the fold.
    const portalOrigin = Math.round(
      Math.min(140, Math.max(104, window.innerHeight * 0.14)),
    );
    const irisAt = (radius: string) =>
      `circle(${radius} at 50% ${portalOrigin}px)`;
    // Keep the ring and the clip on the exact same origin even when the
    // mobile browser's `innerHeight` and CSS `vh` disagree.
    section.style.setProperty("--portal-origin", `${portalOrigin}px`);
    const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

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

      // Hidden start. The reveal is scrubbed by the section's live viewport
      // position, so it always plays on screen even when lazy content above
      // the section shifts the layout after the page has mounted.
      gsap.set(portalMaskRef.current, {
        clipPath: irisAt("0%"),
        webkitClipPath: irisAt("0%"),
      });
      gsap.set(portalBackdropRef.current, { autoAlpha: 1 });
      gsap.set(irisOverlayRef.current, { autoAlpha: 0 });
      gsap.set(irisRingRef.current, { scale: 0.08, autoAlpha: 1 });
      gsap.set(".section-heading__title", { x: -48, autoAlpha: 0 });
      gsap.set(".section-heading__meta", { y: -32, autoAlpha: 0 });
      gsap.set(".section-heading__copy", { y: -32, autoAlpha: 0 });
      gsap.set(".journey-row", { y: 36, autoAlpha: 0 });
      gsap.set(".journey-aside > *", { x: 48, autoAlpha: 0 });

      // Portal: the black surface irises open while the ring expands.
      const portalTl = gsap.timeline({ paused: true });
      portalTl
        .set(irisOverlayRef.current, { autoAlpha: 1 }, 0)
        .to(
          portalMaskRef.current,
          {
            clipPath: irisAt("160%"),
            webkitClipPath: irisAt("160%"),
            duration: 1,
            ease: "power2.inOut",
          },
          0,
        )
        .to(
          portalBackdropRef.current,
          { autoAlpha: 0, duration: 1, ease: "power2.inOut" },
          0,
        )
        .to(
          irisRingRef.current,
          { scale: 4.4, duration: 1, ease: "power2.inOut" },
          0,
        )
        .to(
          irisRingRef.current,
          { autoAlpha: 0, duration: 0.3, ease: "power2.out" },
          0.7,
        );

      // Heading, aside cards and timeline rows follow the portal.
      const contentTl = gsap.timeline({ paused: true });
      contentTl
        .to(
          ".section-heading__title",
          { x: 0, autoAlpha: 1, duration: 0.32, ease: "power3.out" },
          0,
        )
        .to(
          ".section-heading__meta, .section-heading__copy",
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.3,
            stagger: 0.04,
            ease: "power3.out",
          },
          0.05,
        )
        .to(
          ".journey-aside > *",
          {
            x: 0,
            autoAlpha: 1,
            duration: 0.3,
            stagger: 0.05,
            ease: "power3.out",
          },
          0.04,
        )
        .to(
          ".journey-row",
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.34,
            stagger: 0.06,
            ease: "power3.out",
          },
          0.14,
        );

      let portalTarget = 0;
      let portalShown = 0;
      let contentTarget = 0;
      let contentShown = 0;

      const measure = () => {
        const top = section.getBoundingClientRect().top;
        const vh = window.innerHeight;
        // Iris opens from ~65% to ~30% of the viewport height, so the circle
        // is already on screen while it grows.
        portalTarget = clamp01((vh * 0.65 - top) / (vh * 0.35));
        // Content lands while the section settles under the navbar.
        contentTarget = clamp01((vh * 0.55 - top) / (vh * 0.25));
      };

      const tick = () => {
        portalShown += (portalTarget - portalShown) * 0.2;
        contentShown += (contentTarget - contentShown) * 0.2;
        if (Math.abs(portalTarget - portalShown) < 0.0005) {
          portalShown = portalTarget;
        }
        if (Math.abs(contentTarget - contentShown) < 0.0005) {
          contentShown = contentTarget;
        }
        portalTl.progress(portalShown);
        contentTl.progress(contentShown);
      };

      measure();
      portalShown = portalTarget;
      contentShown = contentTarget;
      portalTl.progress(portalShown);
      contentTl.progress(contentShown);

      window.addEventListener("scroll", measure, { passive: true });
      window.addEventListener("resize", measure);
      gsap.ticker.add(tick);

      return () => {
        observer.disconnect();
        marqueeTween.kill();
        orbitTween.kill();
        portalTl.kill();
        contentTl.kill();
        window.removeEventListener("scroll", measure);
        window.removeEventListener("resize", measure);
        gsap.ticker.remove(tick);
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
