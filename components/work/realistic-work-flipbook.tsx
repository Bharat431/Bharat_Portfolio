"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import HTMLFlipBook from "react-pageflip";
import { ArrowUpRight, Github } from "lucide-react";
import LampBookSection from "@/components/lamp/LampBookSection";
import { MobileProjectStack } from "@/components/work/mobile-project-stack";
import { ProjectCard } from "@/components/work/project-card";
import { ProjectVisual } from "@/components/work/project-visual";
import { profile, type Project } from "@/lib/data";
import { isProgrammaticScroll, scrollToTarget } from "@/lib/scroll";

/**
 * Scroll-driven magazine flipbook.
 *
 * The cover and the five project spreads are real StPageFlip leaves, so the
 * paper bends and casts a spread shadow while it turns. A tall sticky track
 * maps scroll progress onto page flips; corner drags are handled by the
 * library itself. Narrow screens and reduced-motion users get the original
 * stacked project cards instead.
 */

const COVER_IMAGE_SRC = "/images/pho1-magazine-cover.png";
const FLIP_QUERY = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";
const TOTAL_STATES_PADDING = 1; // cover + project spreads
const FLIP_STYLE: React.CSSProperties = {};

type FlipState = "read" | "user_fold" | "fold_corner" | "flipping";

type FlipInstance = {
  flip: (page: number, corner?: "top" | "bottom") => void;
  getCurrentPageIndex: () => number;
  getState: () => FlipState;
  destroy: () => void;
};

type FlipBookHandle = {
  pageFlip: () => FlipInstance | undefined;
};

type PageProps = {
  children: React.ReactNode;
  className?: string;
  label?: string;
};

const Page = forwardRef<HTMLDivElement, PageProps>(function Page(
  { children, className = "", label },
  ref,
) {
  return (
    <div
      ref={ref}
      className={`flip-page ${className}`}
      aria-label={label}
    >
      <div className="flip-page-inner">{children}</div>
      <div className="spine-crease-shadow" aria-hidden="true" />
    </div>
  );
});

export function RealisticWorkFlipbook({
  projects,
  aside,
}: {
  projects: Project[];
  aside?: React.ReactNode;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<FlipBookHandle>(null);
  const flipRef = useRef<FlipInstance | null>(null);

  const appliedSpreadRef = useRef(0);
  const mountedRef = useRef(false);
  const userDraggedRef = useRef(false);

  const [isFlipMode, setIsFlipMode] = useState(false);
  const [active, setActive] = useState(0);

  const totalStates = projects.length + TOTAL_STATES_PADDING;

  useEffect(() => {
    const media = window.matchMedia(FLIP_QUERY);
    const sync = () => setIsFlipMode(media.matches);

    sync();
    media.addEventListener("change", sync);

    return () => media.removeEventListener("change", sync);
  }, []);

  // Destroy the StPageFlip instance on real unmount, but leave it alive during
  // React StrictMode's simulated unmount/remount so the book does not go blank.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      const flip = flipRef.current;

      window.setTimeout(() => {
        if (mountedRef.current || !flip) return;

        try {
          flip.destroy();
        } catch {
          // The wrapper may already be detached by React.
        }
      }, 0);
    };
  }, []);

  const syncFromScroll = useCallback(() => {
    const track = trackRef.current;
    const flip = bookRef.current?.pageFlip();
    if (!track || !flip) return;

    // Nav / back-to-top jumps should not flip five spreads while flying past
    // the book. The jump completion dispatches one final scroll sync.
    if (isProgrammaticScroll()) return;

    const rect = track.getBoundingClientRect();

    // Only drive page turns while the sticky track can actually be seen.
    // Without this, nav jumps to Contact/About keep flipping all five spreads
    // after the book has already left the viewport.
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;

    const scrollable = Math.max(rect.height - window.innerHeight, 1);
    const progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);

    const spread = Math.min(
      Math.max(Math.floor(progress * totalStates), 0),
      totalStates - 1,
    );

    const state = flip.getState();
    // eslint-disable-next-line no-console
    console.log(
      "[book] sync",
      JSON.stringify({
        progress: Number(progress.toFixed(3)),
        spread,
        applied: appliedSpreadRef.current,
        state,
        top: Math.round(rect.top),
      }),
    );
    if (
      spread === appliedSpreadRef.current ||
      state === "flipping" ||
      state === "fold_corner" ||
      state === "user_fold"
    ) {
      return;
    }

    appliedSpreadRef.current = spread;
    const targetPage = spread === 0 ? 0 : spread * 2 - 1;
    // eslint-disable-next-line no-console
    console.log("[book] flip ->", targetPage, "spread", spread);
    flip.flip(targetPage, progress > 0.5 ? "bottom" : "top");
  }, [totalStates]);

  const syncScrollToSpread = useCallback(
    (spread: number) => {
      const track = trackRef.current;
      if (!track) return;

      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
      const progress = spread <= 0 ? 0 : (spread + 0.5) / totalStates;

      scrollToTarget(trackTop + scrollable * progress, {
        offset: 0,
        immediate: true,
      });
    },
    [totalStates],
  );

  useEffect(() => {
    if (!isFlipMode) return;

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        syncFromScroll();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [isFlipMode, syncFromScroll]);

  const handleFlip = useCallback(
    (event: { data: number | string }) => {
      const page = typeof event.data === "number" ? event.data : 0;
      const spread = page <= 0 ? 0 : Math.ceil(page / 2);
      // eslint-disable-next-line no-console
      console.log("[book] onFlip page", page, "spread", spread);

      appliedSpreadRef.current = spread;
      setActive(
        Math.max(0, Math.min(projects.length - 1, spread - 1)),
      );

      // A corner drag changes the page outside the scroll timeline. Move the
      // document to the matching progress so the next scroll event does not
      // immediately flip the page back.
      if (userDraggedRef.current) {
        userDraggedRef.current = false;
        syncScrollToSpread(spread);
      }
    },
    [projects.length, syncScrollToSpread],
  );

  const handleStateChange = useCallback((event: { data: string }) => {
    if (event.data === "user_fold") {
      userDraggedRef.current = true;
      return;
    }

    if (event.data === "read") {
      window.setTimeout(() => {
        userDraggedRef.current = false;
      }, 0);
    }
  }, []);

  const handleInit = useCallback(() => {
    flipRef.current = bookRef.current?.pageFlip() ?? null;
  }, []);

  const goToProject = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;

      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
      const progress = (index + 1.5) / totalStates;

      scrollToTarget(trackTop + scrollable * progress, { offset: 0 });
    },
    [totalStates],
  );

  const pages = useMemo(() => {
    const cover = (
      <Page
        key="cover"
        className="flip-page--cover"
        label="The New Operator — selected work cover"
      >
        <div className="flip-cover">
          <Image
            src={COVER_IMAGE_SRC}
            alt=""
            fill
            sizes="(min-width: 900px) 52vw, 100vw"
            className="flip-cover__backdrop"
            aria-hidden="true"
            draggable={false}
          />
          <Image
            src={COVER_IMAGE_SRC}
            alt="The New Operator — selected work magazine cover"
            fill
            sizes="(min-width: 900px) 52vw, 100vw"
            className="flip-cover__image"
            draggable={false}
          />
          <div className="flip-cover__meta" aria-hidden="true">
            <span>SELECTED PROJECT / 02</span>
            <span>SCROLL OR DRAG THE CORNER</span>
          </div>
        </div>
      </Page>
    );

    const spreads = projects.flatMap((project, index) => {
      const folio = String(index + 1).padStart(2, "0");
      const titleHref =
        project.titleHref ?? project.repo ?? profile.github;
      const demoHref = project.demo ?? profile.linkedin;
      const demoLabel =
        project.demoLabel ?? (project.demo ? "Live demo" : "Request demo");

      return [
        <Page
          key={`${project.index}-left`}
          className="flip-page--left"
          label={`Project ${project.index}: ${project.title}`}
        >
          <article className="flip-page__body flip-page__body--left">
            <header className="flip-page__eyebrow">
              <span>
                PROJECT / <b>{project.index}</b>
              </span>
              <span>{project.status}</span>
            </header>

            <div className="flip-page__content">
              <p className="flip-page__category">{project.category}</p>

              <h3 className="flip-page__title">
                <a
                  href={titleHref}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {project.title}
                  <ArrowUpRight size={18} strokeWidth={1.4} />
                </a>
              </h3>

              <p className="flip-page__summary">{project.summary}</p>
              <p className="flip-page__details">{project.details}</p>

              <ul
                className="tag-list flip-page__tags"
                aria-label={`${project.title} stack`}
              >
                {project.stack.map((item) => (
                  <li key={item} className="tag">
                    {item}
                  </li>
                ))}
              </ul>

              <footer className="flip-page__footer">
                <div className="project-card__metric">
                  <span>{project.metric.label}</span>
                  <strong>{project.metric.value}</strong>
                </div>

                <div className="project-card__links">
                  {project.repo ? (
                    <a
                      href={project.repo}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="project-link"
                      aria-label={`${project.title} on GitHub`}
                    >
                      <Github size={14} strokeWidth={1.7} />
                      GitHub
                    </a>
                  ) : null}

                  <a
                    href={demoHref}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="project-link project-link--accent"
                    aria-label={`${project.title} — ${demoLabel}`}
                  >
                    {demoLabel}
                    <ArrowUpRight size={14} strokeWidth={1.7} />
                  </a>
                </div>
              </footer>
            </div>

            <span className="flip-page__folio" aria-hidden="true">
              {folio} / {String(projects.length).padStart(2, "0")}
            </span>
          </article>
        </Page>,

        <Page
          key={`${project.index}-right`}
          className="flip-page--right"
          label={`Project ${project.index} architecture diagram`}
        >
          <div className="flip-page__body flip-page__body--right">
            <header className="flip-page__eyebrow">
              <span>
                ARCHITECTURE / <b>{project.index}</b>
              </span>
              <span>FIG. {folio}</span>
            </header>

            <div className="flip-page__visual">
              <ProjectVisual visual={project.visual} />
            </div>

            <footer className="flip-page__visual-foot">
              <span>{project.metric.label}</span>
              <strong>{project.metric.value}</strong>
            </footer>
          </div>
        </Page>,
      ];
    });

    return [cover, ...spreads];
  }, [projects]);

  const activeProject = projects[active] ?? projects[0];
  const activeNumber = String(active + 1).padStart(2, "0");
  const projectCount = String(projects.length).padStart(2, "0");

  if (!isFlipMode) {
    return (
      <>
        {/* Phones only (<768px): sticky stacking project cards. */}
        <MobileProjectStack projects={projects} aside={aside} />

        {/* >=768px (and reduced-motion): the original stacked cards. */}
        <div className="work-flipbook-fallback work-flipbook-fallback--stacked">
          {aside ? (
            <div className="work-flipbook-fallback__aside">{aside}</div>
          ) : null}
          {projects.map((project) => (
            <ProjectCard project={project} key={project.index} />
          ))}
        </div>
      </>
    );
  }

  return (
    <div
      ref={trackRef}
      className="work-flipbook-track"
      data-work-flipbook
      aria-label="Selected work magazine"
    >
      <div className="work-flipbook-sticky">
        <div className="work-flipbook-layout">
          {aside ? <div className="work-flipbook-aside">{aside}</div> : null}

          <div className="work-flipbook-main">
            <div className="work-flipbook-stage">
              <LampBookSection>
                <HTMLFlipBook
                  ref={bookRef}
                  width={520}
                  height={660}
                  size="stretch"
                  minWidth={300}
                  maxWidth={720}
                  minHeight={420}
                  maxHeight={900}
                  startPage={0}
                  startZIndex={0}
                  autoSize
                  showCover
                  drawShadow
                  maxShadowOpacity={0.65}
                  flippingTime={900}
                  usePortrait={false}
                  mobileScrollSupport={false}
                  clickEventForward
                  useMouseEvents
                  showPageCorners
                  disableFlipByClick={false}
                  swipeDistance={30}
                  className="portfolio-flipbook"
                  style={FLIP_STYLE}
                  onFlip={handleFlip}
                  onChangeState={handleStateChange}
                  onInit={handleInit}
                >
                  {pages}
                </HTMLFlipBook>
              </LampBookSection>
            </div>

            <div className="work-book__progress work-flipbook-progress">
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
                    onClick={() => goToProject(index)}
                  />
                ))}
              </div>

              <span className="work-book__caption" aria-live="polite">
                <b>{activeNumber}</b> — {activeProject.title}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RealisticWorkFlipbook;
