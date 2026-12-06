"use client";

import { ArrowUpRight, Github, Linkedin, Mail } from "lucide-react";
import SmartLockBeam from "@/components/flashlight/SmartLockBeam";
import { BackToTop } from "@/components/ui/back-to-top";
import { useRole } from "@/components/providers/role-context";
import { profile } from "@/lib/data";
import { getRoleView, roleViewContent } from "@/lib/roles";

export function Contact() {
  const { role } = useRole();
  const viewRole = getRoleView(role);
  const view = roleViewContent[viewRole];

  const primaryHref =
    viewRole === "client"
      ? `mailto:?subject=`
      : profile.linkedin;
  const primaryExternal = viewRole !== "client";

  return (
    <SmartLockBeam>
      <section
        id="contact"
        className="section section--contact"
        data-parallax-scope
      >
        <div className="contact__atmosphere" aria-hidden="true">
          <div className="contact__glow" data-parallax data-speed="0.1" />
          <div className="contact__contours" />
          <div className="contact__pixels">
            {Array.from({ length: 14 }).map((_, index) => (
              <span key={index} />
            ))}
          </div>
        </div>

        <div className="container-x">
          <div className="contact__head" data-reveal-group>
            <p className="eyebrow" data-reveal>
              <span className="eyebrow__mark">05 //</span> {view.contactEyebrow}
            </p>
            <h2 className="contact__title slb-shadow" data-reveal>
              {view.contactTitle[0]}
              <br />
              <span>{view.contactTitle[1]}</span>
              <em>{view.contactTitle[2]}</em>
            </h2>
            <p className="contact__copy" data-reveal>
              {view.contactCopy}
            </p>
          </div>

          <div className="contact__actions" data-reveal-group>
            <a
              href={primaryHref}
              target={primaryExternal ? "_blank" : undefined}
              rel={primaryExternal ? "noreferrer noopener" : undefined}
              className="button button--primary button--large"
              data-lock={viewRole === "client" ? "START A PROJECT" : "OPEN LINKEDIN"}
              data-reveal
            >
              {viewRole === "client" ? (
                <Mail size={17} strokeWidth={1.7} />
              ) : (
                <Linkedin size={17} strokeWidth={1.7} />
              )}
              <span>{view.contactPrimaryCta}</span>
              <ArrowUpRight size={16} strokeWidth={1.8} />
            </a>
            <a
              href={viewRole === "client" ? profile.linkedin : profile.github}
              target="_blank"
              rel="noreferrer noopener"
              className="button button--ghost button--large"
              data-lock={viewRole === "client" ? "OPEN LINKEDIN" : "VIEW GITHUB"}
              data-reveal
            >
              {viewRole === "client" ? (
                <Linkedin size={17} strokeWidth={1.7} />
              ) : (
                <Github size={17} strokeWidth={1.7} />
              )}
              <span>{viewRole === "client" ? "Connect on LinkedIn" : view.contactSecondaryCta}</span>
              <ArrowUpRight size={16} strokeWidth={1.8} />
            </a>
            <a
              href={viewRole === "client" ? profile.github : `mailto:`}
              target={viewRole === "client" ? "_blank" : undefined}
              rel={viewRole === "client" ? "noreferrer noopener" : undefined}
              className="button button--ghost button--large"
              data-lock={viewRole === "client" ? "VIEW GITHUB" : "SEND EMAIL"}
              data-reveal
            >
              {viewRole === "client" ? (
                <Github size={17} strokeWidth={1.7} />
              ) : (
                <Mail size={17} strokeWidth={1.7} />
              )}
              <span>{viewRole === "client" ? "See GitHub" : profile.email}</span>
              <ArrowUpRight size={16} strokeWidth={1.8} />
            </a>
            <span className="contact__availability" data-reveal>
              <span className="status-pill__dot" aria-hidden="true" />
              {view.contactAvailability}
            </span>
          </div>

          <footer className="footer">
            <div className="footer__top">
              <div className="footer__brand">
                <span className="footer__mark">
                  BM<span>.</span>
                </span>
                <p>
                  Designed &amp; built by Bharat More.
                  <br />
                  Dark editorial systems, rendered in code.
                </p>
              </div>

              <div className="footer__meta">
                <div>
                  <span className="footer__label">STACK</span>
                  <p>Next.js · TypeScript · GSAP · Three.js</p>
                </div>
                <div>
                  <span className="footer__label">MODE</span>
                  <p>{viewRole === "client" ? "Remote / worldwide — Available for freelance" : "Remote / hybrid — Open to work"}</p>
                </div>
              </div>

              <BackToTop dataLock="BACK TO TOP" />
            </div>

            <div className="footer__bottom">
              <span>BHARAT MORE</span>
              <span className="footer__center">
                <span className="footer__dot" aria-hidden="true" />
                TRUST001 / SYSTEM ONLINE
              </span>
              <span>PORTFOLIO / V2.0</span>
            </div>
          </footer>
        </div>
      </section>
    </SmartLockBeam>
  );
}