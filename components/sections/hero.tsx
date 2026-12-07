"use client";

import Image from "next/image";
import {
  ArrowUpRight,
  Atom,
  Boxes,
  Cloud,
  Container,
  Github,
  Link2,
  Linkedin,
  Triangle,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { HeroBrief } from "@/components/hero/hero-brief";
import { useRole } from "@/components/providers/role-context";
import {
  heroPartners,
  heroStats,
  profile,
  type HeroPartnerGlyph,
} from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";

const partnerGlyphs: Record<HeroPartnerGlyph, LucideIcon> = {
  graph: Workflow,
  chain: Link2,
  cone: Triangle,
  nodes: Boxes,
  bolt: Zap,
  atom: Atom,
  container: Container,
  cloud: Cloud,
};

export function Hero() {
  const { role } = useRole();
  const view = roleViewContent[getRoleView(role)];

  return (
    <section id="top" className="hero">
      <div className="hero__bg" aria-hidden="true">
        <div
          className="hero__bg-image"
          data-hero-parallax
          data-depth="0.7"
        />
        <div className="hero__bg-veil" />
      </div>

      <div
        className="hero__atmosphere"
        aria-hidden="true"
        data-hero-parallax
        data-depth="0.55"
      >
        <div className="hero__glow" />
        <div className="hero__arc-glow" />
        <div className="hero__contours" />
        <div className="hero__floor" />
        <div className="hero__specks" />
      </div>

      <div
        className="hero__word-wrap"
        aria-hidden="true"
        data-hero-parallax
        data-depth="0.4"
      >
        <div className="hero__word-stack">
          <svg
            className="hero__word"
            viewBox="0 0 1040 230"
            preserveAspectRatio="xMidYMid meet"
            focusable="false"
          >
            <defs>
              <linearGradient
                id="hero-word-gradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#d94a4a" />
                <stop offset="38%" stopColor="#c93b3b" />
                <stop offset="66%" stopColor="#a92f34" />
                <stop offset="100%" stopColor="#641c22" />
              </linearGradient>
            </defs>
            <text
              x="520"
              y="184"
              textAnchor="middle"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
            >
              PORTFOLIO
            </text>
          </svg>

          <svg
            className="hero__word hero__word--ghost hero__word--red"
            viewBox="0 0 1040 230"
            preserveAspectRatio="xMidYMid meet"
            focusable="false"
            aria-hidden="true"
          >
            <text
              x="520"
              y="184"
              textAnchor="middle"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
            >
              PORTFOLIO
            </text>
          </svg>

          <svg
            className="hero__word hero__word--ghost hero__word--light"
            viewBox="0 0 1040 230"
            preserveAspectRatio="xMidYMid meet"
            focusable="false"
            aria-hidden="true"
          >
            <text
              x="520"
              y="184"
              textAnchor="middle"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
            >
              PORTFOLIO
            </text>
          </svg>
        </div>
      </div>

      <div
        className="hero-portrait-layer"
        aria-hidden="true"
        data-hero-parallax
        data-depth="0.1"
      >
        <Image
          src="/images/pho1-transparent.png"
          alt="Bharat portrait"
          width={928}
          height={1028}
          sizes="(max-width: 900px) 92vw, 46vw"
          priority
          className="hero-portrait-img"
        />
      </div>

      <div className="hero__shell">
        <div className="hero__copy">
          <p className="hero__eyebrow" data-hero-fade>
            <span className="hero__greeting">
              <span className="fx-pewpew" role="img" aria-label="Hello, I'm">
                <b aria-hidden="true" style={{ ["--i" as string]: 0 }}>H</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 1 }}>e</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 2 }}>l</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 3 }}>l</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 4 }}>o</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 5 }}>,</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 6 }}>{"\u00A0"}</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 7 }}>I</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 8 }}>&apos;</b>
                <b aria-hidden="true" style={{ ["--i" as string]: 9 }}>m</b>
              </span>
            </span>
          </p>

          <h1 className="hero__name hero__title" aria-label={profile.name}>
            <div className="hero__name-mask">
              <div
                className="hero__name-line hero__name-line--avendisk"
                data-hero-line
                data-text="BHARAT"
              >
                <div className="fx-typehammer" role="img" aria-label="BHARAT">
                  <b aria-hidden="true" style={{ ["--i" as string]: 0 }}>B</b>
                  <b aria-hidden="true" style={{ ["--i" as string]: 1 }}>H</b>
                  <b aria-hidden="true" style={{ ["--i" as string]: 2 }}>A</b>
                  <b aria-hidden="true" style={{ ["--i" as string]: 3 }}>R</b>
                  <b aria-hidden="true" style={{ ["--i" as string]: 4 }}>A</b>
                  <b aria-hidden="true" style={{ ["--i" as string]: 5 }}>T</b>
                </div>
              </div>
            </div>
            <span className="hero__name-dot" aria-hidden="true" />
          </h1>

          <p className="hero__role-label" data-hero-fade>
            <span>{view.heroRoleTop}</span>
            <span className="hero__role-tail">{view.heroRoleBottom}</span>
          </p>

          <HeroBrief />
        </div>

        <aside className="hero__rail" aria-label="Profile snapshot">
          <p className="hero__rail-kicker">PROFILE / 2026</p>

          <div className="hero__stats" data-hero-aside>
            {heroStats.map((stat) => (
              <div className="hero__stat" key={stat.label}>
                <span className="hero__stat-value">{stat.value}</span>
                <span className="hero__stat-label">{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="hero__rail-links" data-hero-aside>
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Bharat More on GitHub"
            >
              <Github size={13} strokeWidth={1.7} aria-hidden="true" />
              GitHub
              <ArrowUpRight size={12} strokeWidth={1.7} aria-hidden="true" />
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Bharat More on LinkedIn"
            >
              <Linkedin size={13} strokeWidth={1.7} aria-hidden="true" />
              LinkedIn
              <ArrowUpRight size={12} strokeWidth={1.7} aria-hidden="true" />
            </a>
          </div>

          <div className="hero__scroll" data-hero-fade>
            <span className="hero__scroll-label">SCROLL TO EXPLORE</span>
            <span className="hero__scroll-line" aria-hidden="true">
              <span className="hero__scroll-thumb" />
            </span>
            <span className="hero__scroll-index">01 — 05</span>
          </div>
        </aside>
      </div>

      <div className="hero__logos" aria-label="Core technology stack">
        <div className="container-x hero__logos-inner" data-hero-fade>
          <span className="hero__logos-label">
            <span aria-hidden="true" />
            BUILT WITH /
          </span>

          <div className="hero__logo-viewport">
            <div className="hero__logo-track">
              {[0, 1].map((group) => (
                <div
                  className="hero__logo-group"
                  key={group}
                  aria-hidden={group === 1 ? true : undefined}
                >
                  {heroPartners.map((partner) => {
                    const Glyph = partnerGlyphs[partner.glyph];
                    return (
                      <span
                        className="hero__logo"
                        key={`${group}-${partner.name}`}
                      >
                        <Glyph
                          size={13}
                          strokeWidth={1.5}
                          aria-hidden="true"
                          className="hero__logo-glyph"
                        />
                        <span className="hero__logo-name">{partner.name}</span>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
