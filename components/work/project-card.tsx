import { ArrowUpRight, Github } from "lucide-react";
import type { Project } from "@/lib/data";
import { profile } from "@/lib/data";
import { ProjectVisual } from "@/components/work/project-visual";

export function ProjectCard({ project }: { project: Project }) {
  const demoHref = project.demo ?? profile.linkedin;
  const demoLabel = project.demoLabel ?? (project.demo ? "Live demo" : "Request demo");
  const titleHref = project.titleHref ?? project.repo ?? profile.github;

  return (
    <article
      className={`project-card ${
        project.featured ? "project-card--featured" : ""
      }`}
    >
      <div className="project-card__top">
        <span className="project-card__index">
          PROJECT / <b>{project.index}</b>
        </span>
        <span className="project-card__status">
          <span className="project-card__status-dot" aria-hidden="true" />
          {project.status}
        </span>
      </div>

      <div className="project-card__visual">
        <ProjectVisual visual={project.visual} />
      </div>

      <div className="project-card__content">
        <p className="project-card__category">{project.category}</p>
        <h3 className="project-card__title">
          <a
            href={titleHref}
            target="_blank"
            rel="noreferrer noopener"
            className="project-card__title-link"
          >
            {project.title}
            <ArrowUpRight
              size={19}
              strokeWidth={1.4}
              className="project-card__title-arrow"
            />
          </a>
        </h3>
        <p className="project-card__summary">{project.summary}</p>
        {project.featured ? (
          <p className="project-card__details">{project.details}</p>
        ) : null}

        <ul className="tag-list" aria-label={`${project.title} stack`}>
          {project.stack.map((item) => (
            <li key={item} className="tag">
              {item}
            </li>
          ))}
        </ul>

        <div className="project-card__footer">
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
        </div>
      </div>
    </article>
  );
}
