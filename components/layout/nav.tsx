"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Github, Linkedin, Mail, Menu, X } from "lucide-react";
import { useRole } from "@/components/providers/role-context";
import { RoleSwitcher } from "@/components/ui/role-switcher";
import { navLinks, profile } from "@/lib/data";
import { getRoleView, roleFocusSections, roleViewContent } from "@/lib/roles";
import { scrollToTarget, startScroll, stopScroll } from "@/lib/scroll";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { role } = useRole();
  const focusSections = role ? roleFocusSections[role] : [];
  const view = roleViewContent[getRoleView(role)];

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 40;
      setScrolled((previous) => (previous === next ? previous : next));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const sections = navLinks
      .map((link) => document.querySelector<HTMLElement>(link.href))
      .filter((section): section is HTMLElement => Boolean(section));

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // A zero-height sampling line at 40% of the viewport. Ratio-based
        // bands never trigger for tall sections (the Projects section is
        // 2400px+), so a line is the reliable way to pick the section
        // currently under the reading position.
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) setActive(`#${visible.target.id}`);
      },
      { rootMargin: "-40% 0px -60% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;

    stopScroll();
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      startScroll();
    };
  }, [open]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const goTo = useCallback(
    (href: string) => {
      setOpen(false);
      window.setTimeout(() => {
        if (href === "#top") {
          scrollToTarget(0);
          return;
        }
        scrollToTarget(href, { offset: -78 });
      }, 30);
    },
    [],
  );

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="site-header__inner">
          <a
            href="#top"
            className="brand"
            aria-label="Bharat More — back to top"
            onClick={(event) => {
              event.preventDefault();
              goTo("#top");
            }}
          >
            <span className="brand__mark">
              BM<span className="brand__dot">.</span>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Primary">
            {navLinks.map((link) => (
              <a
                key={link.index}
                href={link.href}
                className={`desktop-nav__link ${
                  active === link.href ? "is-active" : ""
                } ${focusSections.includes(link.href) ? "is-role-focus" : ""}`}
                aria-current={active === link.href ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  goTo(link.href);
                }}
              >
                {focusSections.includes(link.href) ? (
                  <span className="desktop-nav__focus-dot" aria-hidden="true" />
                ) : null}
                <span className="desktop-nav__index">{link.index}</span>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <span className="availability">
              <span className="availability__pulse" aria-hidden="true" />
              <span className="availability__text">{view.navAvailability}</span>
            </span>

            <RoleSwitcher />

            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer noopener"
              className="icon-button"
              aria-label="Bharat More on GitHub"
            >
              <Github size={16} strokeWidth={1.6} />
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              className="icon-button icon-button--hide-sm"
              aria-label="Bharat More on LinkedIn"
            >
              <Linkedin size={16} strokeWidth={1.6} />
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="icon-button icon-button--hide-sm"
              aria-label="Email Bharat More"
            >
              <Mail size={16} strokeWidth={1.6} />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              className="menu-button"
              onClick={() => setOpen((previous) => !previous)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
        <div className="site-header__hairline" />
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${open ? "is-open" : ""}`}
        aria-hidden={!open}
      >
        <div className="mobile-menu__grid" aria-hidden="true" />
        <div className="mobile-menu__inner">
          <p className="eyebrow">
            <span className="eyebrow__mark">NAV //</span> INDEX
          </p>
          <nav className="mobile-menu__nav" aria-label="Mobile primary">
            {navLinks.map((link, index) => (
              <a
                key={link.index}
                href={link.href}
                className={`mobile-menu__link ${
                  focusSections.includes(link.href) ? "is-role-focus" : ""
                }`}
                tabIndex={open ? 0 : -1}
                onClick={(event) => {
                  event.preventDefault();
                  goTo(link.href);
                }}
              >
                <span className="mobile-menu__index">0{index + 1}</span>
                <span>{link.label}</span>
                <ArrowUpRight
                  size={22}
                  strokeWidth={1.2}
                  className="mobile-menu__arrow"
                />
              </a>
            ))}
          </nav>

          <div className="mobile-menu__footer">
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer noopener"
              className="mobile-menu__social"
            >
              <Github size={16} /> GITHUB
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              className="mobile-menu__social"
            >
              <Linkedin size={16} /> LINKEDIN
            </a>
            <a
              href={`mailto:${profile.email}`}
              className="mobile-menu__social"
            >
              <Mail size={16} /> EMAIL
            </a>
            <span className="mobile-menu__status">
              <span className="availability__pulse" aria-hidden="true" />
              {view.navAvailability}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
