import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.VERIFY_URL ?? "http://localhost:3000";
const executablePath =
  process.env.CHROME_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

const results = [];
const record = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
    "--disable-gpu-sandbox",
  ],
});

function attachDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    consoleWarnings: [],
    pageErrors: [],
    failedRequests: [],
    badResponses: [],
  };

  page.on("console", (message) => {
    if (message.type() === "error") diagnostics.consoleErrors.push(message.text());
    if (message.type() === "warning") diagnostics.consoleWarnings.push(message.text());
  });
  page.on("pageerror", (error) => diagnostics.pageErrors.push(error.message));
  page.on("requestfailed", (request) =>
    diagnostics.failedRequests.push(
      `${request.url()} :: ${request.failure()?.errorText ?? "unknown"}`,
    ),
  );
  page.on("response", (response) => {
    if (response.status() >= 400) {
      diagnostics.badResponses.push(`${response.status()} ${response.url()}`);
    }
  });

  return diagnostics;
}

async function newSession(contextOptions) {
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  const diagnostics = attachDiagnostics(page);
  return { context, page, diagnostics };
}

async function passGate(page, roleId) {
  await page.waitForSelector("[data-experience-gate]", { timeout: 20000 });
  await page.waitForFunction(
    () =>
      document.querySelector("[data-experience-gate]")?.dataset.phase ===
      "gate",
    null,
    { timeout: 25000 },
  );

  const gateInfo = await page.evaluate(() => {
    const gate = document.querySelector("[data-experience-gate]");
    return {
      phase: gate?.dataset.phase ?? "",
      heading:
        document
          .querySelector(".intro-gate__title")
          ?.textContent?.replace(/\s+/g, " ")
          .trim() ?? "",
      question:
        document
          .querySelector(".intro-gate__question")
          ?.textContent?.replace(/\s+/g, " ")
          .trim() ?? "",
      cards: Array.from(document.querySelectorAll("[data-role-card]")).map(
        (card) => card.dataset.roleCard,
      ),
      progress: gate?.dataset.progress ?? "",
      locked: document.documentElement.classList.contains("intro-locked"),
      overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      canvasReady: Boolean(
        document.querySelector("canvas[data-intro-canvas='ready']"),
      ),
    };
  });

  await page.locator(`[data-role-card="${roleId}"]`).click();
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.intro === "complete" &&
      !document.querySelector("[data-experience-gate]"),
    null,
    { timeout: 25000 },
  );
  await page.waitForTimeout(1200);

  return gateInfo;
}

/* ---------------------------------------------------------------- */
/* Desktop                                                           */
/* ---------------------------------------------------------------- */

const desktop = await newSession({ viewport: { width: 1440, height: 900 } });
const { page } = desktop;
const response = await page.goto(BASE, {
  waitUntil: "domcontentloaded",
  timeout: 60000,
});
record("HTTP document responds 200", response?.status() === 200, `status ${response?.status()}`);

await page.waitForSelector("[data-experience-gate]", { timeout: 20000 });
const preloaderInfo = await page.evaluate(() => {
  const gate = document.querySelector("[data-experience-gate]");
  const count = document.querySelector(".intro-preloader__count span");
  const bar = document.querySelector(".intro-preloader__bar span");
  const parsed = Number.parseInt(count?.textContent ?? "", 10);

  return {
    phase: gate?.dataset.phase ?? "",
    progressText: count?.textContent?.trim() ?? "",
    progressNumber: Number.isFinite(parsed) ? parsed : null,
    barWidth: bar ? getComputedStyle(bar).transform : null,
    locked: document.documentElement.classList.contains("intro-locked"),
  };
});
record(
  "Smoky preloader appears with a progress counter",
  ["loading", "gate"].includes(preloaderInfo.phase) &&
    preloaderInfo.progressNumber !== null &&
    preloaderInfo.barWidth !== null,
  `phase=${preloaderInfo.phase} counter=${preloaderInfo.progressText} bar=${preloaderInfo.barWidth}`,
);
record(
  "Intro gate locks page scroll while open",
  preloaderInfo.locked,
  `locked=${preloaderInfo.locked}`,
);

const gateInfo = await passGate(page, "recruiter");
record(
  "Welcome gate shows role-selection copy",
  gateInfo.heading.includes("Hii, I'm Bharat") &&
    gateInfo.question === "Who wants to see my profile?",
  `${gateInfo.heading} / ${gateInfo.question}`,
);
record(
  "Three role cards render: Recruiter / Developer / Client",
  JSON.stringify(gateInfo.cards) ===
    JSON.stringify(["recruiter", "developer", "client"]),
  gateInfo.cards.join(" | "),
);
record(
  "Three.js intro canvas initialises behind the gate",
  gateInfo.canvasReady,
  `progress=${gateInfo.progress}% canvas=${gateInfo.canvasReady}`,
);
record(
  "Role gate itself has no horizontal overflow",
  gateInfo.overflow,
  "1440px viewport",
);

const roleState = await page.evaluate(() => ({
  role: document.documentElement.dataset.role ?? "",
  intro: document.documentElement.dataset.intro ?? "",
  switcher:
    document
      .querySelector(".role-switcher--desktop .role-switcher__label")
      ?.textContent?.trim() ?? "",
  focusSections: Array.from(
    document.querySelectorAll("main section[data-role-focus]"),
  ).map((section) => section.id),
  focusLinks: document.querySelectorAll(".desktop-nav__link.is-role-focus")
    .length,
  triggers: document.documentElement.dataset.scrollTriggers ?? "",
}));
record(
  "Recruiter choice reveals portfolio with role highlights",
  roleState.role === "recruiter" &&
    roleState.intro === "complete" &&
    roleState.focusSections.length >= 2 &&
    roleState.focusLinks >= 2 &&
    roleState.switcher.toLowerCase().includes("recruiter"),
  `role=${roleState.role} sections=${roleState.focusSections.join(",")} navDots=${roleState.focusLinks} switcher="${roleState.switcher}"`,
);
record(
  "GSAP ScrollTriggers initialise once after the gate",
  Number.parseInt(roleState.triggers, 10) >= 3,
  `triggers=${roleState.triggers || "missing"}`,
);

await page.locator(".role-switcher--desktop .role-switcher__pill").click();
await page.waitForTimeout(200);
await page.locator('.role-switcher--desktop [data-role-option="developer"]').click();
await page.waitForTimeout(700);
const switchedRole = await page.evaluate(() => ({
  role: document.documentElement.dataset.role ?? "",
  focusSections: Array.from(
    document.querySelectorAll("main section[data-role-focus]"),
  ).map((section) => section.id),
  switcher:
    document
      .querySelector(".role-switcher--desktop .role-switcher__label")
      ?.textContent?.trim() ?? "",
}));
record(
  "Navbar role switcher re-targets the highlighted sections",
  switchedRole.role === "developer" &&
    switchedRole.switcher === "Developer" &&
    switchedRole.focusSections.includes("work"),
  `role=${switchedRole.role} switcher=${switchedRole.switcher} sections=${switchedRole.focusSections.join(",")}`,
);

await page.locator(".role-switcher--desktop .role-switcher__pill").click();
await page.waitForTimeout(200);
await page.locator('.role-switcher--desktop [data-role-option="recruiter"]').click();
await page.waitForTimeout(500);

const h1 = await page.locator("h1").innerText();
record(
  "Hero identity renders",
  h1.includes("BHARAT"),
  h1.replace(/\s+/g, " ").trim(),
);

const heroGeometry = await page.evaluate(() => {
  const box = (selector) => {
    const element = document.querySelector(selector);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    };
  };
  const word = document.querySelector(".hero__word");
  const wordStyle = word ? getComputedStyle(word) : null;
  const wordWrapStyle = document.querySelector(".hero__word-wrap")
    ? getComputedStyle(document.querySelector(".hero__word-wrap"))
    : null;
  const copyStyle = document.querySelector(".hero__copy")
    ? getComputedStyle(document.querySelector(".hero__copy"))
    : null;
  const role = document.querySelector(".hero__role-label");
  const cta = document.querySelector(".hero__cta");
  const statValues = Array.from(
    document.querySelectorAll(".hero__stat-value"),
  ).map((node) => {
    const style = getComputedStyle(node);
    return {
      text: node.textContent?.trim() ?? "",
      color: style.color,
      weight: Number.parseInt(style.fontWeight, 10),
    };
  });
  const hero = document.querySelector(".hero");

  return {
    copy: box(".hero__copy"),
    eyebrow: box(".hero__eyebrow"),
    greeting: box(".hero__greeting"),
    title: box(".hero__title"),
    role: box(".hero__role-label"),
    roleText: role
      ? Array.from(role.children)
          .map((node) => node.textContent?.trim() ?? "")
          .join(" / ")
      : "",
    roleColor: role ? getComputedStyle(role).color : "",
    intro: box(".hero__intro"),
    cta: box(".hero__cta"),
    ctaText: cta
      ? cta.textContent?.replace(/\s+/g, " ").trim() ?? ""
      : "",
    ctaColor: cta ? getComputedStyle(cta).backgroundColor : "",
    word: box(".hero__word"),
    wordText: word?.textContent?.trim() ?? "",
    wordColor: wordStyle?.color ?? "",
    wordSize: wordStyle ? Number.parseFloat(wordStyle.fontSize) : 0,
    wordLayer: wordWrapStyle ? Number.parseInt(wordWrapStyle.zIndex, 10) : null,
    copyLayer: copyStyle ? Number.parseInt(copyStyle.zIndex, 10) : null,
    titleColor: document.querySelector(".hero__title")
      ? getComputedStyle(document.querySelector(".hero__title")).color
      : "",
    titleWeight: document.querySelector(".hero__title")
      ? Number.parseInt(
          getComputedStyle(document.querySelector(".hero__title")).fontWeight,
          10,
        )
      : 0,
    titleSize: document.querySelector(".hero__title")
      ? Number.parseFloat(
          getComputedStyle(document.querySelector(".hero__title")).fontSize,
        )
      : 0,
    introColor: document.querySelector(".hero__intro")
      ? getComputedStyle(document.querySelector(".hero__intro")).color
      : "",
    introWidth: document.querySelector(".hero__intro")
      ? Number.parseFloat(
          getComputedStyle(document.querySelector(".hero__intro")).maxWidth,
        )
      : 0,
    statValues,
    heroHeight: hero ? hero.getBoundingClientRect().height : 0,
    viewport: { width: window.innerWidth, height: window.innerHeight },
  };
});
const geometryOk =
  heroGeometry.copy &&
  heroGeometry.eyebrow &&
  heroGeometry.greeting &&
  heroGeometry.title &&
  heroGeometry.role &&
  heroGeometry.intro &&
  heroGeometry.cta &&
  heroGeometry.word;
record(
  "Hero copy title stays contained in its column",
  Boolean(
    geometryOk &&
      heroGeometry.title.right <= heroGeometry.copy.right + 1 &&
      heroGeometry.title.left >= heroGeometry.copy.left - 1,
  ),
  geometryOk
    ? `copy=${heroGeometry.copy.left.toFixed(0)}–${heroGeometry.copy.right.toFixed(0)} title=${heroGeometry.title.left.toFixed(0)}–${heroGeometry.title.right.toFixed(0)}`
    : "missing hero geometry",
);
record(
  "Hero copy aligns to a 6–8% left margin",
  Boolean(
    geometryOk &&
      heroGeometry.copy.left / heroGeometry.viewport.width >= 0.055 &&
      heroGeometry.copy.left / heroGeometry.viewport.width <= 0.09 &&
      Math.abs(heroGeometry.greeting.left - heroGeometry.copy.left) <= 1 &&
      Math.abs(heroGeometry.role.left - heroGeometry.copy.left) <= 1,
  ),
  geometryOk
    ? `left=${heroGeometry.copy.left.toFixed(0)}px (${((heroGeometry.copy.left / heroGeometry.viewport.width) * 100).toFixed(1)}%)`
    : "missing hero geometry",
);
record(
  "Greeting, name, two-line role and CTA stack in order",
  Boolean(
    geometryOk &&
      heroGeometry.greeting.bottom <= heroGeometry.title.top + 1 &&
      heroGeometry.title.bottom <= heroGeometry.role.top + 1 &&
      heroGeometry.role.bottom <= heroGeometry.intro.top + 1 &&
      heroGeometry.intro.bottom <= heroGeometry.cta.top + 1,
  ),
  geometryOk
    ? `greeting=${heroGeometry.greeting.top.toFixed(0)} name=${heroGeometry.title.top.toFixed(0)} role=${heroGeometry.role.top.toFixed(0)} intro=${heroGeometry.intro.top.toFixed(0)} cta=${heroGeometry.cta.top.toFixed(0)}`
    : "missing hero geometry",
);
record(
  "Role stacks as AI & FULL-STACK / ENGINEER in coral red",
  Boolean(
    geometryOk &&
      heroGeometry.roleText === "AI & FULL-STACK / ENGINEER" &&
      heroGeometry.role.height >= heroGeometry.role.width * 0.25 &&
      /rgb\(229,\s*72,\s*77\)/.test(heroGeometry.roleColor),
  ),
  geometryOk
    ? `role="${heroGeometry.roleText}" color=${heroGeometry.roleColor} box=${heroGeometry.role.width.toFixed(0)}x${heroGeometry.role.height.toFixed(0)}`
    : "missing hero geometry",
);
record(
  "Bio wraps in a tight white column under the role",
  Boolean(
    geometryOk &&
      /rgb\(244,\s*244,\s*245\)/.test(heroGeometry.introColor) &&
      heroGeometry.introWidth >= 340 &&
      heroGeometry.introWidth <= 400,
  ),
  geometryOk
    ? `intro=${heroGeometry.introWidth.toFixed(0)}px color=${heroGeometry.introColor}`
    : "missing hero geometry",
);
record(
  "Single laser-crimson VIEW WORK CTA sits under the bio",
  Boolean(
    geometryOk &&
      /VIEW WORK/i.test(heroGeometry.ctaText) &&
      /rgb\(255,\s*23,\s*68\)/.test(heroGeometry.ctaColor),
  ),
  geometryOk
    ? `cta="${heroGeometry.ctaText}" color=${heroGeometry.ctaColor}`
    : "missing hero geometry",
);
record(
  "Greeting and name overlap the PORTFOLIO watermark",
  Boolean(
    geometryOk &&
      heroGeometry.greeting.top < heroGeometry.word.bottom &&
      heroGeometry.greeting.bottom > heroGeometry.word.top &&
      (heroGeometry.title.top + heroGeometry.title.bottom) / 2 >
        heroGeometry.word.top &&
      (heroGeometry.title.top + heroGeometry.title.bottom) / 2 <
        heroGeometry.word.bottom,
  ),
  geometryOk
    ? `greeting=${heroGeometry.greeting.top.toFixed(0)}–${heroGeometry.greeting.bottom.toFixed(0)} nameCentre=${((heroGeometry.title.top + heroGeometry.title.bottom) / 2).toFixed(0)} word=${heroGeometry.word.top.toFixed(0)}–${heroGeometry.word.bottom.toFixed(0)}`
    : "missing hero geometry",
);
record(
  "BHARAT. renders as a heavy white condensed display name",
  Boolean(
    geometryOk &&
      /rgb\(255,\s*255,\s*255\)/.test(heroGeometry.titleColor) &&
      heroGeometry.titleWeight >= 800 &&
      heroGeometry.titleSize >= 120,
  ),
  geometryOk
    ? `size=${heroGeometry.titleSize.toFixed(0)}px weight=${heroGeometry.titleWeight} color=${heroGeometry.titleColor}`
    : "missing hero geometry",
);
record(
  "Right-rail stats are bold white / coral and aligned",
  Boolean(
    heroGeometry.statValues.length === 3 &&
      heroGeometry.statValues[0].color === "rgb(255, 255, 255)" &&
      heroGeometry.statValues[1].color === "rgb(255, 255, 255)" &&
      heroGeometry.statValues[0].weight >= 700 &&
      /rgb\(229,\s*72,\s*77\)/.test(heroGeometry.statValues[2].color),
  ),
  heroGeometry.statValues
    .map((stat) => `${stat.text}:${stat.color}/${stat.weight}`)
    .join(" "),
);
record(
  "Giant PORTFOLIO backdrop word renders in crimson red",
  Boolean(
    geometryOk &&
      heroGeometry.wordText === "PORTFOLIO" &&
      heroGeometry.word.width >= heroGeometry.viewport.width * 0.8 &&
      heroGeometry.wordSize >= 200 &&
      /rgb\(201,\s*59,\s*59\)/.test(heroGeometry.wordColor),
  ),
  geometryOk
    ? `word="${heroGeometry.wordText}" color=${heroGeometry.wordColor} size=${heroGeometry.wordSize.toFixed(0)}px width=${heroGeometry.word.width.toFixed(0)}px`
    : "missing backdrop word",
);
record(
  "Backdrop word sits behind the editorial copy",
  Boolean(
    geometryOk &&
      heroGeometry.wordLayer !== null &&
      heroGeometry.copyLayer !== null &&
      heroGeometry.wordLayer < heroGeometry.copyLayer,
  ),
  geometryOk
    ? `layers=${heroGeometry.wordLayer}<${heroGeometry.copyLayer}`
    : "missing hero geometry",
);
record(
  "Hero composition fits the first desktop viewport",
  geometryOk && heroGeometry.heroHeight <= heroGeometry.viewport.height + 1,
  geometryOk
    ? `heroHeight=${heroGeometry.heroHeight.toFixed(0)} viewport=${heroGeometry.viewport.height}`
    : "missing hero geometry",
);

const content = await page.evaluate(() => ({
  projects: document.querySelectorAll(".project-card").length,
  projectTitles: Array.from(
    document.querySelectorAll(".project-card__title"),
  ).map((node) => node.textContent?.replace(/\s+/g, " ").trim()),
  stack: document.querySelectorAll(".stack-badge").length,
  linkedin: Array.from(
    document.querySelectorAll('a[href*="linkedin.com/in/bharat-more22"]'),
  ).length,
  github: Array.from(
    document.querySelectorAll('a[href^="https://github.com/Bharat431"]'),
  ).length,
}));
record(
  "Five featured projects render",
  content.projects === 5 &&
    content.projectTitles.every((title) => Boolean(title)),
  `${content.projects} cards: ${content.projectTitles.join(" | ")}`,
);
record(
  "Tech stack renders 18 badges",
  content.stack === 18,
  `${content.stack} stack badges`,
);
record(
  "Profile links point to LinkedIn + GitHub",
  content.linkedin > 0 && content.github > 0,
  `linkedin=${content.linkedin} github=${content.github}`,
);

const glInfo = await page.evaluate(() => {
  const heroBg = document.querySelector(".hero__bg-image");
  const siteBg = document.querySelector(".site-bg__image");
  const resources = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name);

  return {
    heroCursor: {
      canvas: Boolean(document.querySelector("canvas[data-hero-pixels]")),
      container: Boolean(document.querySelector(".hero__pixels")),
    },
    heroBackground: {
      image: heroBg ? getComputedStyle(heroBg).backgroundImage : "",
      size: heroBg ? getComputedStyle(heroBg).backgroundSize : null,
      loaded: resources.some((name) =>
        name.includes("hero-section-background"),
      ),
    },
    siteBackground: {
      image: siteBg ? getComputedStyle(siteBg).backgroundImage : "",
      size: siteBg ? getComputedStyle(siteBg).backgroundSize : null,
    },
    heroImages: document.querySelectorAll(".hero img").length,
    bharatResources: resources.filter((name) => name.includes("bharat")).length,
    canvasCount: document.querySelectorAll("canvas").length,
  };
});

record(
  "Hero cursor effect is fully removed",
  !glInfo.heroCursor.canvas && !glInfo.heroCursor.container,
  `canvas=${glInfo.heroCursor.canvas} container=${glInfo.heroCursor.container}`,
);
record(
  "Hero background image loads and covers viewport",
  glInfo.heroBackground.image.includes("hero-section-background") &&
    glInfo.heroBackground.loaded &&
    glInfo.heroBackground.size === "cover",
  `${glInfo.heroBackground.image || "no background"} size=${glInfo.heroBackground.size}`,
);
record(
  "Site-wide background layer is removed",
  !glInfo.siteBackground.image,
  `${glInfo.siteBackground.image || "no background"} size=${glInfo.siteBackground.size}`,
);
record(
  "Hero section renders no portrait images",
  glInfo.heroImages === 0 && glInfo.bharatResources === 0,
  `hero <img>=${glInfo.heroImages} portrait assets=${glInfo.bharatResources}`,
);

const parallaxBefore = await page.evaluate(() =>
  Array.from(document.querySelectorAll("[data-parallax]")).map((element) => ({
    speed: element.getAttribute("data-speed"),
    transform: getComputedStyle(element).transform,
  })),
);

await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
await page.waitForTimeout(1400);

const parallaxAfter = await page.evaluate(() =>
  Array.from(document.querySelectorAll("[data-parallax]")).map((element) => ({
    speed: element.getAttribute("data-speed"),
    transform: getComputedStyle(element).transform,
  })),
);
const changedLayers = parallaxAfter.filter((layer, index) => {
  return layer.transform !== parallaxBefore[index]?.transform;
});
const matrices = new Set(
  changedLayers.map((layer) => layer.transform).filter((value) => value !== "none"),
);
record(
  "Multi-depth parallax moves with scroll",
  changedLayers.length >= 3 && matrices.size >= 2,
  `${changedLayers.length} layers changed / ${matrices.size} distinct matrices`,
);

const scrollProgress = await page.evaluate(() => {
  const bar = document.querySelector("[data-scroll-progress]");
  return {
    transform: bar ? getComputedStyle(bar).transform : "none",
    scrollY: window.scrollY,
  };
});
record(
  "Scroll progress + Lenis window scroll active",
  scrollProgress.scrollY > 900 && scrollProgress.transform !== "none",
  `scrollY=${scrollProgress.scrollY} transform=${scrollProgress.transform}`,
);

await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
await page.waitForTimeout(900);

const anchors = await page.evaluate(() => {
  const links = Array.from(document.querySelectorAll('a[href^="#"]'));
  return links
    .map((link) => link.getAttribute("href"))
    .filter((href) => href && href !== "#")
    .filter((href, index, all) => all.indexOf(href) === index)
    .map((href) => ({
      href,
      exists: Boolean(document.querySelector(href)),
    }));
});
record(
  "Every in-page nav anchor resolves",
  anchors.every((anchor) => anchor.exists),
  anchors.map((anchor) => `${anchor.href}:${anchor.exists ? "ok" : "missing"}`).join(" "),
);

const desktopOverflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  bodyScrollWidth: document.body.scrollWidth,
}));
record(
  "No horizontal overflow at 1440px",
  desktopOverflow.scrollWidth <= desktopOverflow.innerWidth + 1,
  `scrollWidth=${desktopOverflow.scrollWidth} innerWidth=${desktopOverflow.innerWidth}`,
);

const hydrationMessages = desktop.diagnostics.consoleErrors.filter((error) =>
  /hydrat|did not match|server rendered/i.test(error),
);
record(
  "No hydration errors in console",
  hydrationMessages.length === 0,
  hydrationMessages[0] ?? "clean",
);
const glMessages = desktop.diagnostics.consoleErrors.filter((error) =>
  /webgl|shader|glsl|three\.js|context lost/i.test(error),
);
record(
  "No WebGL / GLSL console errors",
  glMessages.length === 0,
  glMessages[0] ?? "clean",
);
const triggerCountA = await page.evaluate(
  () => document.documentElement.dataset.scrollTriggers ?? "",
);
await page.waitForTimeout(800);
const triggerCountB = await page.evaluate(
  () => document.documentElement.dataset.scrollTriggers ?? "",
);
record(
  "ScrollTrigger count is stable (no StrictMode duplicates)",
  triggerCountA === triggerCountB &&
    Number.parseInt(triggerCountA, 10) >= 3,
  `${triggerCountA} → ${triggerCountB}`,
);
record(
  "No page-level runtime exceptions",
  desktop.diagnostics.pageErrors.length === 0,
  desktop.diagnostics.pageErrors[0] ?? "clean",
);
record(
  "No failed requests or 4xx/5xx assets",
  desktop.diagnostics.failedRequests.length === 0 &&
    desktop.diagnostics.badResponses.length === 0,
  [...desktop.diagnostics.failedRequests, ...desktop.diagnostics.badResponses][0] ??
    "clean",
);

await page.screenshot({
  path: path.join(process.cwd(), "verification-desktop.png"),
  fullPage: false,
});

/* ---------------------------------------------------------------- */
/* Responsive overflow checks                                        */
/* ---------------------------------------------------------------- */

for (const width of [1280, 1024, 768, 390]) {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
  await page.waitForTimeout(900);
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  record(
    `No horizontal overflow at ${width}px`,
    overflow.scrollWidth <= overflow.innerWidth + 1 &&
      overflow.bodyScrollWidth <= overflow.innerWidth + 1,
    `scrollWidth=${overflow.scrollWidth} body=${overflow.bodyScrollWidth} innerWidth=${overflow.innerWidth}`,
  );
}

await desktop.context.close();

/* ---------------------------------------------------------------- */
/* Touch / mobile                                                    */
/* ---------------------------------------------------------------- */

const mobile = await newSession({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const mobilePage = mobile.page;
await mobilePage.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
const mobileGateInfo = await passGate(mobilePage, "developer");
record(
  "Mobile gate fits and chooses a role",
  mobileGateInfo.overflow &&
    mobileGateInfo.heading.includes("Hii, I'm Bharat") &&
    mobileGateInfo.cards.length === 3,
  `overflow=${mobileGateInfo.overflow} cards=${mobileGateInfo.cards.length}`,
);
await mobilePage.waitForTimeout(800);

const touchEnv = await mobilePage.evaluate(() => {
  return {
    coarse: window.matchMedia("(pointer: coarse)").matches,
    maxTouchPoints: navigator.maxTouchPoints,
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
    heroCursor: Boolean(
      document.querySelector("canvas[data-hero-pixels], .hero__pixels"),
    ),
    heroImages: document.querySelectorAll(".hero img").length,
  };
});
record(
  "Mobile reports coarse pointer",
  touchEnv.coarse || touchEnv.maxTouchPoints > 0,
  `coarse=${touchEnv.coarse} maxTouchPoints=${touchEnv.maxTouchPoints}`,
);
record(
  "Touch devices render no hero cursor effect",
  !touchEnv.heroCursor,
  `heroCursor=${touchEnv.heroCursor}`,
);
record(
  "Mobile hero renders no portrait images",
  touchEnv.heroImages === 0,
  `hero <img>=${touchEnv.heroImages}`,
);
record("Mobile has no horizontal overflow", touchEnv.overflow, "390px viewport");

await mobilePage.locator(".menu-button").click();
await mobilePage.waitForTimeout(600);
const menuOpen = await mobilePage.evaluate(() => {
  const menu = document.querySelector("#mobile-menu");
  return {
    visible: menu?.getAttribute("aria-hidden") === "false",
    bodyOverflow: document.body.style.overflow,
    expanded: document
      .querySelector(".menu-button")
      ?.getAttribute("aria-expanded"),
  };
});
record(
  "Mobile navigation opens and locks scroll",
  menuOpen.visible && menuOpen.bodyOverflow === "hidden" && menuOpen.expanded === "true",
  `aria-hidden=${!menuOpen.visible} bodyOverflow=${menuOpen.bodyOverflow || "unset"}`,
);
await mobilePage.locator(".menu-button").click();
await mobilePage.waitForTimeout(500);

record(
  "Mobile console clean",
  mobile.diagnostics.pageErrors.length === 0 &&
    mobile.diagnostics.consoleErrors.filter((error) => /hydrat/i.test(error))
      .length === 0,
  mobile.diagnostics.pageErrors[0] ?? "clean",
);

await mobilePage.screenshot({
  path: path.join(process.cwd(), "verification-mobile.png"),
  fullPage: false,
});
await mobile.context.close();

/* ---------------------------------------------------------------- */
/* Reduced motion                                                    */
/* ---------------------------------------------------------------- */

const reduced = await newSession({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const reducedPage = reduced.page;
await reducedPage.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
const reducedGateInfo = await passGate(reducedPage, "client");
record(
  "Reduced-motion gate still offers the role choice",
  reducedGateInfo.heading.includes("Hii, I'm Bharat") &&
    reducedGateInfo.cards.length === 3,
  `cards=${reducedGateInfo.cards.join(" | ")}`,
);
// Let hydration settle into the reduced-motion state rather than relying on a
// fixed delay (the suite runs several WebGL contexts in parallel).
await reducedPage.waitForTimeout(900);

const reducedInfo = await reducedPage.evaluate(() => {
  return {
    role: document.documentElement.dataset.role ?? "",
    introCanvas: Boolean(document.querySelector(".intro-canvas")),
    gateGone: !document.querySelector("[data-experience-gate]"),
    heroCursor: Boolean(
      document.querySelector("canvas[data-hero-pixels], .hero__pixels"),
    ),
    heroImages: document.querySelectorAll(".hero img").length,
    heroBackground: (() => {
      const background = document.querySelector(".hero__bg-image");
      return background ? getComputedStyle(background).backgroundImage : null;
    })(),
    siteBackground: (() => {
      const background = document.querySelector(".site-bg__image");
      return background ? getComputedStyle(background).backgroundImage : null;
    })(),
    overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
  };
});
record(
  "Reduced motion renders no hero cursor effect",
  !reducedInfo.heroCursor,
  `heroCursor=${reducedInfo.heroCursor}`,
);
record(
  "Reduced motion skips the intro WebGL layer",
  reducedInfo.gateGone && !reducedInfo.introCanvas && reducedInfo.role === "client",
  `gateGone=${reducedInfo.gateGone} introCanvas=${reducedInfo.introCanvas} role=${reducedInfo.role}`,
);
record(
  "Reduced motion keeps the hero background image",
  Boolean(reducedInfo.heroBackground?.includes("hero-section-background.jpg")) &&
    reducedInfo.heroImages === 0,
  `${reducedInfo.heroBackground || "no background"} heroImages=${reducedInfo.heroImages}`,
);
record(
  "Reduced motion renders no site background layer",
  !reducedInfo.siteBackground,
  reducedInfo.siteBackground ? "background present" : "background absent",
);
record("Reduced motion layout has no overflow", reducedInfo.overflow, "1440px viewport");

await reducedPage.screenshot({
  path: path.join(process.cwd(), "verification-reduced-motion.png"),
  fullPage: false,
});
await reduced.context.close();

/* ---------------------------------------------------------------- */
/* Summary                                                           */
/* ---------------------------------------------------------------- */

const failed = results.filter((result) => !result.pass);
console.log("\n--- CONSOLE DIAGNOSTICS (desktop) ---");
console.log(
  JSON.stringify(
    {
      consoleErrors: desktop.diagnostics.consoleErrors,
      consoleWarnings: desktop.diagnostics.consoleWarnings.slice(0, 12),
      pageErrors: desktop.diagnostics.pageErrors,
      failedRequests: desktop.diagnostics.failedRequests,
      badResponses: desktop.diagnostics.badResponses,
    },
    null,
    2,
  ),
);

fs.writeFileSync(
  path.join(process.cwd(), "verification-report.json"),
  JSON.stringify({ results, diagnostics: desktop.diagnostics, glInfo, reducedInfo }, null, 2),
);

console.log(
  `\n${results.length - failed.length}/${results.length} checks passed.`,
);
if (failed.length) {
  console.log("FAILED:", failed.map((result) => result.name).join(" | "));
}

await browser.close();
process.exit(failed.length ? 1 : 0);
