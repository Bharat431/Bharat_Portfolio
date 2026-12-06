"use client";

import { ArrowUpRight, Github } from "lucide-react";
import { WorkFlipbookLazy } from "@/components/work/work-flipbook-lazy";
import { useRole } from "@/components/providers/role-context";
import { profile, projects } from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";

export function Work() {
  const { role } = useRole();
  const view = roleViewContent[getRoleView(role)];

  return (
    <section id="work" className="section section--work" data-parallax-scope>
      <div className="section__atmosphere" aria-hidden="true">
        <div
          className="section__glow section__glow--work"
          data-parallax
          data-speed="-0.14"
        />
      </div>

      <div
        className="section__ghost section__ghost--work work-ghost-title"
        aria-hidden="true"
        data-parallax
        data-speed="0.1"
      >
        <span className="work-ghost-title__project">Project</span>
      </div>

      <div className="container-x">
        <WorkFlipbookLazy
          projects={projects}
          aside={
            <div className="work-topline">
              <span className="eyebrow work-topline__eyebrow">
                <span className="eyebrow__mark">02 {"//"}</span>{" "}
                <span className="work-topline__label">
                  <span className="work-topline__label-selected">SELECTED</span>{" "}
                  <span className="work-topline__label-project">PROJECT</span>
                </span>
              </span>
              <span className="work-topline__rule" aria-hidden="true" />
              <span className="section-heading__aside work-topline__aside">{view.workAside}</span>
            </div>
          }
        />

        <div className="work-foot" data-reveal-group>
          <div className="work-foot__note" data-reveal>
            <span className="work-foot__mark" aria-hidden="true" />
            <p>
              {getRoleView(role) === "client" ? (
                <>
                  These builds show the kind of product quality I bring to client work.
                  Need something similar?{" "}
                  <a className="text-ash" href="#contact">Start a project</a> and I’ll walk you through the right approach.
                </>
              ) : (
                <>
                  Repository links open the corresponding GitHub work. Public
                  dashboards open directly, and where a build is not published,
                  use <span className="text-ash">Request demo</span> for a
                  walkthrough.
                </>
              )}
            </p>
          </div>
          <a
            href={`${profile.github}?tab=repositories`}
            target="_blank"
            rel="noreferrer noopener"
            className="text-link"
            data-reveal
          >
            <Github size={15} strokeWidth={1.7} />
            All repositories
            <ArrowUpRight size={14} strokeWidth={1.7} />
          </a>
        </div>
      </div>
    </section>
  );
}
