"use client";

import { ArrowUpRight, Bot, Globe, Rocket, Workflow } from "lucide-react";
import { SeamTransition } from "@/components/effects/seam-transition";
import { SectionHeading } from "@/components/ui/section-heading";
import { TechStackLazy } from "@/components/sections/tech-stack-lazy";
import { useRole } from "@/components/providers/role-context";
import { capabilities } from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";
import { scrollToTarget } from "@/lib/scroll";

type EqualizerWord = {
  text: string;
  accent?: boolean;
  font?: "deltha";
};

function EqualizerTitle({
  words,
  ariaLabel,
}: {
  words: EqualizerWord[];
  ariaLabel: string;
}) {
  let letterIndex = 0;

  return (
    <span className="fx-equalizer" role="img" aria-label={ariaLabel}>
      {words.map((word, wordIndex) => {
        const letters = Array.from(word.text).map((char) => {
          const i = letterIndex++;
          return (
            <b key={`${word.text}-${i}`} style={{ ["--i" as string]: i }}>
              {char}
            </b>
          );
        });

        return (
          <span
            key={`${word.text}-${wordIndex}`}
            className={[
              "fx-equalizer__word",
              word.accent ? "fx-equalizer__word--accent" : "",
              word.font ? `fx-equalizer__word--${word.font}` : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-hidden="true"
          >
            {letters}
          </span>
        );
      })}
    </span>
  );
}

const clientCapabilities = [
  {
    index: "01",
    title: "Custom Websites & Portfolios",
    copy: "High-craft, fast sites that make your work feel credible and memorable.",
    items: [
      "Next.js / React development",
      "Interactive 3D / WebGL experiences",
      "Motion, polish, and performance",
      "Responsive across devices",
    ],
    icon: Globe,
  },
  {
    index: "02",
    title: "Full-Stack Web Applications",
    copy: "End-to-end products built around real workflows, not demo-only screens.",
    items: [
      "MVPs & internal dashboards",
      "APIs & database-backed features",
      "Auth, admin, and business logic",
      "Scalable Next.js / FastAPI stacks",
    ],
    icon: Workflow,
  },
  {
    index: "03",
    title: "AI Agents & Automation",
    copy: "Practical AI that removes manual work and keeps your operations moving.",
    items: [
      "Automated outreach pipelines",
      "Document / data workflows",
      "Custom AI assistants",
      "Python, FastAPI & LangGraph",
    ],
    icon: Bot,
  },
  {
    index: "04",
    title: "Launch & Support",
    copy: "A clear path from idea to a deployed product you can actually use.",
    items: ["Discovery & scope", "Iterative build & feedback", "Deployment & handoff", "Post-launch improvements"],
    icon: Rocket,
  },
] as const;

export function Capabilities() {
  const { role } = useRole();
  const viewRole = getRoleView(role);
  const view = roleViewContent[viewRole];

  return (
    <section
      id="capabilities"
      className="section section--capabilities"
      data-parallax-scope
    >
      {/* Craquelure seam: fractured cut leading into Capabilities. */}
      <div className="section-seam section-seam--capabilities" aria-hidden="true">
        <SeamTransition
          variant="craquelure"
          topColor="#0C0D10"
          bottomColor="#111216"
          accentColor="#FFFFFF"
          height="175px"
        />
      </div>
      <div className="section__atmosphere" aria-hidden="true">
        <div
          className="section__glow section__glow--capabilities"
          data-parallax
          data-speed="-0.12"
        />
      </div>

      <div
        className="section__ghost section__ghost--capabilities"
        aria-hidden="true"
        data-parallax
        data-speed="0.09"
      >
        STACK / 03
      </div>

      <div className="container-x">
                <SectionHeading
          index="03"
          label={viewRole === "client" ? "SERVICES" : "CORE CAPABILITIES"}
          aside={viewRole === "client" ? "WEB / APPS / AI / LAUNCH" : "AI / PRODUCT / BACKEND / CLOUD"}
          title={
            viewRole === "client" ? (
              <EqualizerTitle
                ariaLabel="Built for real business outcomes."
                words={[
                  { text: "Built" },
                  { text: "for" },
                  { text: "real" },
                  { text: "business", accent: true, font: "deltha" },
                  { text: "outcomes." },
                ]}
              />
            ) : (
              <EqualizerTitle
                ariaLabel="Full-stack range, agentic depth."
                words={[
                  { text: "Full-stack" },
                  { text: "range," },
                  { text: "agentic", accent: true },
                  { text: "depth." },
                ]}
              />
            )
          }
          description={view.capabilitiesDescription}
        />

        {viewRole === "client" ? (
          <div className="cap-grid" data-reveal-group>
            {clientCapabilities.map((capability) => {
              const Icon = capability.icon;
              return (
                <article className="cap-card" key={capability.index} data-reveal>
                  <div className="cap-card__top">
                    <span className="cap-card__index">{capability.index}</span>
                    <span className="cap-card__icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={1.5} />
                    </span>
                  </div>
                  <h3 className="cap-card__title">{capability.title}</h3>
                  <p className="cap-card__copy">{capability.copy}</p>
                  <ul className="cap-card__list">
                    {capability.items.map((item) => (
                      <li key={item}>
                        <span aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <a
                    href="#contact"
                    className="text-link"
                    style={{ marginTop: "auto", paddingTop: "1rem" }}
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToTarget("#contact", { offset: -78 });
                    }}
                  >
                    Discuss this
                    <ArrowUpRight size={14} strokeWidth={1.7} />
                  </a>
                </article>
              );
            })}
          </div>
        ) : null}

        <TechStackLazy />
      </div>
    </section>
  );
}
