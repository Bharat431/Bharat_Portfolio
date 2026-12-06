"use client";

import { ArrowRight, Download } from "lucide-react";
import { useRole } from "@/components/providers/role-context";
import { getRoleView, roleViewContent } from "@/lib/roles";

export function HeroBrief() {
  const { role } = useRole();
  const view = roleViewContent[getRoleView(role)];
  const isDownload = "download" in view.secondaryCta;

  return (
    <div className="hero__brief" data-hero-fade>
      <p className="hero__brief-copy hero__intro">{view.intro}</p>

      <div className="hero__actions">
        <a href={view.primaryCta.href} className="hero__cta" data-magnetic>
          <span>{view.primaryCta.label}</span>
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </a>

        <a
          href={view.secondaryCta.href}
          download={isDownload ? view.secondaryCta.download : undefined}
          className="hero__cta hero__cta--ghost"
        >
          <span>{view.secondaryCta.label}</span>
          {isDownload ? (
            <Download size={16} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
          )}
        </a>
      </div>
    </div>
  );
}
