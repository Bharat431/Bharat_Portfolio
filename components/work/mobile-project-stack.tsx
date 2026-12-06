"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Github } from "lucide-react";
import { profile, type Project } from "@/lib/data";

const STICKY_TOP = 76;
const STICKY_STEP = 14;

/**
 * Mobile-only (<768px) sticky stacking cards.
 *
 * Each card is `position: sticky` with a slightly larger top offset and a
 * higher z-index than the one before it, so the next project rises from the
 * bottom and settles over the previous card while scrolling. The desktop
 * flipbook and the >=768px fallback never render this component's layout.
 */
export function MobileProjectStack({
  projects,
  aside,
}: {
  projects: Project[];
  aside?: ReactNode;
}) {
  return (
    <div className="work-mobile-stack">
      {aside ? <div className="work-mobile-stack__aside">{aside}</div> : null}

      <div className="work-mobile-stack__cards">
        {projects.map((project, index) => {
          const demoHref = project.demo ?? profile.linkedin;
          const demoLabel =
            project.demoLabel ?? (project.demo ? "Live demo" : "Request demo");
          const titleHref =
            project.titleHref ?? project.repo ?? profile.github;
          const titleId = `work-mobile-title-${project.index}`;

          return (
            <article
              key={project.index}
              className={`work-mobile-card${
                project.featured ? " work-mobile-card--featured" : ""
              }`}
              style={{
                top: `calc(${STICKY_TOP}px + ${index * STICKY_STEP}px)`,
                zIndex: index + 1,
              }}
              aria-labelledby={titleId}
            >
              <div className="work-mobile-card__top">
                <span className="work-mobile-card__index">
                  PROJECT / <b>{project.index}</b>
                </span>
                <span className="work-mobile-card__status">
                  <span
                    className="work-mobile-card__status-dot"
                    aria-hidden="true"
                  />
                  {project.status}
                </span>
              </div>

              <div className="work-mobile-card__body">
                <p className="work-mobile-card__category">{project.category}</p>

                <h3 className="work-mobile-card__title" id={titleId}>
                  <a
                    href={titleHref}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {project.title}
                    <ArrowUpRight
                      size={18}
                      strokeWidth={1.4}
                      className="work-mobile-card__title-arrow"
                    />
                  </a>
                </h3>

                <p className="work-mobile-card__summary">{project.summary}</p>

                <ul
                  className="tag-list work-mobile-card__tags"
                  aria-label={`${project.title} stack`}
                >
                  {project.stack.map((item) => (
                    <li key={item} className="tag">
                      {item}
                    </li>
                  ))}
                </ul>

                <div className="work-mobile-card__footer">
                  <div className="work-mobile-card__metric">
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
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
