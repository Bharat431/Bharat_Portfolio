import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/inter/wght-italic.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./globals.css";
import "./hero.css";
import "./work-book.css";
import "./work-flipbook.css";
import "./work-mobile-stack.css";

import { ObsidianWidow } from "@/components/effects/obsidian-widow";
import { ScrollChoreography } from "@/components/effects/scroll-choreography";
import { ExperienceGate } from "@/components/intro/experience-gate";
import { Nav } from "@/components/layout/nav";
import { RoleProvider } from "@/components/providers/role-context";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { profile } from "@/lib/data";

const nevera = localFont({
  src: "./fonts/Nevera-Regular.otf",
  variable: "--font-nevera",
  display: "swap",
});

const aeruno = localFont({
  src: "./fonts/Aeruno-Trial.otf",
  variable: "--font-aeruno",
  display: "swap",
});

const avendisk = localFont({
  src: "./fonts/Avendisk-Regular.otf",
  variable: "--font-avendisk",
  display: "swap",
});

const glitchGoblin = localFont({
  src: "./fonts/GlitchGoblin.ttf",
  variable: "--font-glitch-goblin",
  display: "swap",
});

const oxanium = localFont({
  src: "./fonts/Oxanium.ttf",
  variable: "--font-oxanium",
  display: "swap",
  weight: "200 800",
});

const chakraPetch = localFont({
  src: [
    { path: "./fonts/ChakraPetch-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/ChakraPetch-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-chakra-petch",
  display: "swap",
});

const alvera = localFont({
  src: "./fonts/AlveraDEMO-RegularSquare.ttf",
  variable: "--font-alvera",
  display: "swap",
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "Bharat More — AI & Full-Stack Software Engineer",
    template: "%s — Bharat More",
  },
  description:
    "Bharat More is an AI and full-stack software engineer building multi-agent AI systems, workflow automations, and full-stack web applications with Python, React, LangGraph, FastAPI, and modern cloud tooling.",
  keywords: [
    "Bharat More",
    "AI Engineer",
    "Full-Stack Developer",
    "Multi-Agent Systems",
    "LangGraph",
    "LangChain",
    "FastAPI",
    "React",
    "Next.js",
    "Portfolio",
  ],
  authors: [{ name: profile.name }],
  creator: profile.name,
  publisher: profile.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Bharat More — AI & Full-Stack Software Engineer",
    description:
      "Multi-agent AI systems, workflow automations, and full-stack products built with Python, React, LangGraph, FastAPI, and modern cloud tooling.",
    siteName: "Bharat More — Portfolio",
  },
  twitter: {
    card: "summary",
    title: "Bharat More — AI & Full-Stack Software Engineer",
    description:
      "Multi-agent AI systems, workflow automations, and full-stack products.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
  themeColor: "#07080a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${nevera.variable} ${aeruno.variable} ${avendisk.variable} ${glitchGoblin.variable} ${oxanium.variable} ${chakraPetch.variable} ${alvera.variable} intro-locked`}
    >
      <body>
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <RoleProvider>
          <SmoothScroll>
            <div className="scroll-progress" aria-hidden="true">
              <span data-scroll-progress />
            </div>
            <Nav />
            <main id="content" tabIndex={-1}>
              {children}
            </main>
            <ScrollChoreography />
            <ExperienceGate />
          </SmoothScroll>
        </RoleProvider>
        <ObsidianWidow />
      </body>
    </html>
  );
}
