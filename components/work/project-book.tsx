"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ProjectCard } from "@/components/work/project-card";
import type { Project } from "@/lib/data";
import { scrollToTarget } from "@/lib/scroll";

/**
 * Scroll-driven page-flip book.
 *
 * Every project is a leaf with a front face (the project card) and a back face
 * (the editorial verso). The leaves share a left-edge hinge, so scrolling
 * through the pinned stage flips them one at a time, and scrolling back up
 * lays them down again.
 *
 * The 3D mode only exists for wide, motion-friendly viewports. Below 769px and
 * for reduced-motion users the leaves collapse into a plain stacked reading
 * column with no pinning.
 */

const TURN_START_HOLD = 1.7;
const TURN_END_HOLD = 0.25;
const TURN_DISTANCE = 175;
const COVER_OPEN_DURATION = 1.5;

const BOOK_QUERY =
  "(min-width: 769px) and (prefers-reduced-motion: no-preference)";

export function ProjectBook({ projects }: { projects: Project[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [is3D, setIs3D] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(BOOK_QUERY);
    const sync = () => setIs3D(media.matches);

    sync();
    media.addEventListener("change", sync);

    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const pagesRoot = pagesRef.current;
    if (!root || !pagesRoot) return;

    gsap.registerPlugin(ScrollTrigger);

    const pageEls = gsap.utils.toArray<HTMLElement>(
      "[data-book-page]",
      pagesRoot,
    );
    if (!pageEls.length) return;

    const coverEl = pagesRoot.querySelector<HTMLElement>("[data-book-cover]");

    const totalUnits =
      TURN_START_HOLD + pageEls.length + TURN_END_HOLD;
    const pageStart = (index: number) =>
      (TURN_START_HOLD + index) / totalUnits;
    const pageEnd = (index: number) =>
      (TURN_START_HOLD + index + 1) / totalUnits;

    // z-index is discrete, so it is assigned from progress instead of tweened.
    // The turning leaf stays on top; leaves that finished their turn settle
    // into the left stack in turn order, and waiting leaves keep the right
    // stack order.
    const applyDepth = (progress: number) => {
      let nextActive = 0;

      for (let index = 0; index < pageEls.length; index += 1) {
        const page = pageEls[index];
        const start = pageStart(index);
        const end = pageEnd(index);

        let z = 10 + (pageEls.length - index);

        if (progress >= end) {
          z = index + 1;
        } else if (progress >= start) {
          z = 100;
        }

        page.style.zIndex = String(z);

        if (progress >= start) nextActive = index;
      }

      // The closed cover owns the top of the stack until the first page
      // starts turning; after that it is just the inside board underneath.
      if (coverEl) {
        coverEl.style.zIndex =
          progress < TURN_START_HOLD / totalUnits ? "100" : "0";
      }

      if (nextActive !== activeRef.current) {
        activeRef.current = nextActive;
        setActive(nextActive);
      }
    };

    const mm = gsap.matchMedia();

    mm.add(BOOK_QUERY, () => {
      pageEls.forEach((page, index) => {
        gsap.set(page, {
          rotateY: 0,
          x: index * 0.9,
          z: -index * 2,
          zIndex: 10 + (pageEls.length - index),
        });

        gsap.set(page.querySelectorAll<HTMLElement>("[data-page-shade]"), {
          opacity: 0,
        });
      });

      const cover = pagesRoot.querySelector<HTMLElement>("[data-book-cover]");
      const coverShades =
        cover?.querySelectorAll<HTMLElement>("[data-cover-shade]");
      const scene = root.querySelector<HTMLElement>(".work-book__scene");
      const progress = root.querySelector<HTMLElement>(".work-book__progress");

      // Start closed and centered: the cover sits over the right-hand page
      // stack while the spread is shifted so the closed book reads as one
      // centered volume.
      if (cover) {
        gsap.set(cover, { rotateY: 0, z: 1.2 });
      }
      if (coverShades?.length) {
        gsap.set(coverShades, { opacity: 0 });
      }
      if (scene) {
        gsap.set(scene, { x: 0, xPercent: -25 });
      }
      if (progress) {
        gsap.set(progress, { autoAlpha: 0 });
      }

      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: root,
          start: "top 88px",
          end: () =>
            "+=" + Math.round(window.innerHeight * (pageEls.length * 0.9 + 0.6)),
          pin: true,
          scrub: 1.1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => applyDepth(self.progress),
          onRefresh: (self) => applyDepth(self.progress),
        },
      });

      triggerRef.current = timeline.scrollTrigger ?? null;

      // A short beat on page one before the first leaf moves, then one turn
      // per page, then a final beat so the last spread can be read.
      timeline.to({}, { duration: TURN_START_HOLD });

      // Open the cover first, then widen the spread into place.
      if (cover) {
        timeline.to(
          cover,
          {
            rotateY: -178,
            z: 0,
            duration: COVER_OPEN_DURATION,
            ease: "power2.inOut",
          },
          0,
        );
      }

      if (coverShades?.length) {
        timeline
          .to(
            coverShades,
            { opacity: 0.85, duration: 0.72, ease: "sine.in" },
            0.04,
          )
          .to(
            coverShades,
            { opacity: 0.18, duration: 0.78, ease: "sine.out" },
            0.76,
          );
      }

      if (scene) {
        timeline.to(
          scene,
          {
            xPercent: 0,
            duration: COVER_OPEN_DURATION,
            ease: "power2.inOut",
          },
          0,
        );
      }

      if (progress) {
        timeline.to(progress, { autoAlpha: 1, duration: 0.5 }, 1.05);
      }

      pageEls.forEach((page, index) => {
        const at = TURN_START_HOLD + index;
        const shades = page.querySelectorAll<HTMLElement>(
          "[data-page-shade]",
        );

        timeline.to(
          page,
          {
            rotateY: -TURN_DISTANCE,
            duration: 1,
            ease: "power2.inOut",
          },
          at,
        );

        if (shades.length) {
          timeline.to(
            shades,
            { opacity: 0.86, duration: 0.5, ease: "sine.in" },
            at,
          );
          timeline.to(
            shades,
            { opacity: 0.26, duration: 0.5, ease: "sine.out" },
            at + 0.5,
          );
        }
      });

      timeline.to({}, { duration: TURN_END_HOLD });

      applyDepth(0);
      ScrollTrigger.refresh();

      return () => {
        triggerRef.current = null;
        pageEls.forEach((page, index) => {
          page.style.zIndex = String(pageEls.length - index);
        });
        if (coverEl) coverEl.style.zIndex = "";
      };
    });

    return () => {
      mm.revert();
      triggerRef.current = null;
    };
  }, []);

  const goToPage = useCallback(
    (index: number) => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const totalUnits =
        TURN_START_HOLD + projects.length + TURN_END_HOLD;
      const targetProgress =
        (TURN_START_HOLD + index + 0.02) / totalUnits;
      const top =
        trigger.start + (trigger.end - trigger.start) * targetProgress;

      scrollToTarget(top, { offset: 0 });
    },
    [projects.length],
  );

  const activeProject = projects[active] ?? projects[0];
  const activeNumber = String(active + 1).padStart(2, "0");
  const projectCount = String(projects.length).padStart(2, "0");

  return (
    <div
      className="work-book"
      ref={rootRef}
      data-work-book
      data-active-page={active + 1}
    >
      <div className="work-book__stage">
        <div className="work-book__scene">
          <div className="work-book__spread" aria-hidden="true">
            <div className="work-book__cover">
              <span className="work-book__cover-kicker">
                SELECTED PROJECT / 02
              </span>

              <span className="work-book__cover-title">
                Five systems.
                <br />
                One operator.
              </span>

              <span className="work-book__cover-meta">
                <span>05 PROJECTS</span>
                <span>AI × FULL-STACK</span>
              </span>

              <span className="work-book__cover-hint">
                Scroll to turn
                <i className="work-book__cover-arrow" />
              </span>
            </div>

            <div className="work-book__endpaper">
              <span className="work-book__endpaper-index">END / 05</span>
              <p className="work-book__endpaper-copy">
                The rest of the work lives in the repositories.
              </p>
              <span className="work-book__endpaper-mark">BM / 2026</span>
            </div>
          </div>

          <span className="work-book__spine" aria-hidden="true" />

          <div className="work-book__pages" ref={pagesRef}>
            <div
              className="work-page work-page--cover"
              data-book-cover
              aria-hidden="true"
            >
              <div className="work-page__face work-page__face--front work-cover__front">
                <Image
                  src="/images/book.png"
                  alt=""
                  fill
                  sizes="(min-width: 769px) 50vw, 100vw"
                  className="work-cover__backdrop"
                  loading="eager"
                  aria-hidden="true"
                  draggable={false}
                />
                <Image
                  src="/images/book.png"
                  alt=""
                  fill
                  sizes="(min-width: 769px) 50vw, 100vw"
                  className="work-cover__image"
                  loading="eager"
                  draggable={false}
                />
                <span
                  className="work-page__shade"
                  data-cover-shade
                  aria-hidden="true"
                />
              </div>

              <div className="work-page__face work-page__face--back work-cover__back">
                <div className="work-cover__inside">
                  <span className="work-cover__inside-kicker">
                    SELECTED PROJECT / 02
                  </span>
                  <span className="work-cover__inside-title">
                    Five systems.
                    <br />
                    One operator.
                  </span>
                  <span className="work-cover__inside-meta">
                    AI × FULL-STACK / 2026
                  </span>
                </div>
                <span
                  className="work-page__shade work-page__shade--back"
                  data-cover-shade
                  aria-hidden="true"
                />
              </div>

              <span className="work-page__edge" aria-hidden="true" />
            </div>

            {projects.map((project, index) => {
              const folio = String(index + 1).padStart(2, "0");
              const isActive = active === index;

              return (
                <div
                  className={`work-page${isActive ? " is-active" : ""}`}
                  key={project.index}
                  data-book-page
                  style={{ zIndex: projects.length - index }}
                  inert={is3D && !isActive}
                >
                  <div className="work-page__face work-page__face--front">
                    <ProjectCard project={project} />
                    <span className="work-page__folio" aria-hidden="true">
                      {folio} / {projectCount}
                    </span>
                    <span
                      className="work-page__shade"
                      data-page-shade
                      aria-hidden="true"
                    />
                  </div>

                  <div
                    className="work-page__face work-page__face--back"
                    aria-hidden="true"
                  >
                    <div className="work-verso">
                      <span className="work-verso__index">{folio}</span>
                      <span className="work-verso__kicker">
                        {project.category}
                      </span>
                      <h3 className="work-verso__title">{project.title}</h3>
                      <p className="work-verso__copy">{project.details}</p>

                      <ul className="work-verso__stack">
                        {project.stack.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>

                      <div className="work-verso__footer">
                        <span>{project.metric.label}</span>
                        <strong>{project.metric.value}</strong>
                      </div>
                    </div>
                    <span
                      className="work-page__shade work-page__shade--back"
                      data-page-shade
                      aria-hidden="true"
                    />
                  </div>

                  <span className="work-page__edge" aria-hidden="true" />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="work-book__progress">
        <span className="work-book__count" aria-hidden="true">
          <b>{activeNumber}</b> / {projectCount}
        </span>

        <div
          className="work-book__dots"
          role="group"
          aria-label="Project pages"
        >
          {projects.map((project, index) => (
            <button
              type="button"
              key={project.index}
              className={`work-book__dot${
                active === index ? " is-active" : ""
              }`}
              aria-label={`Go to project ${project.index}: ${project.title}`}
              aria-current={active === index ? "true" : undefined}
              onClick={() => goToPage(index)}
            />
          ))}
        </div>

        <span className="work-book__caption" aria-live="polite">
          <b>{activeNumber}</b> — {activeProject.title}
        </span>
      </div>
    </div>
  );
}
