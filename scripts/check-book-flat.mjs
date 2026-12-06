import { chromium } from "playwright-core";

const mode = process.argv[2] ?? "mobile";
const executablePath =
  process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext(
  mode === "mobile"
    ? {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      }
    : {
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        reducedMotion: "reduce",
      },
);

await context.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    if (typeof type === "string" && type.includes("webgl")) return null;
    return original.call(this, type, ...args);
  };
});

const page = await context.newPage();
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await page.waitForFunction(
  () => document.querySelector("[data-experience-gate]")?.dataset.phase === "gate",
  { timeout: 30000 },
);
await page.locator('[data-role-card="recruiter"]').click();
await page.waitForFunction(() => !document.querySelector("[data-experience-gate]"), {
  timeout: 20000,
});
await page.waitForTimeout(1400);

const state = await page.evaluate(() => {
  const cover = document.querySelector("[data-book-cover]");
  const coverImg = document.querySelector(".work-cover__image");
  const stage = document.querySelector(".work-book__stage");
  const scene = document.querySelector(".work-book__scene");
  const progress = document.querySelector(".work-book__progress");
  const pages = [...document.querySelectorAll("[data-book-page]")];
  const byDisplay = (el) => (el ? getComputedStyle(el).display : null);
  const bookTop = document.querySelector(".work-book").getBoundingClientRect().top;
  window.scrollTo({ top: bookTop + 200, behavior: "instant" });
  return {
    coverDisplay: byDisplay(cover),
    coverImgDisplay: byDisplay(coverImg),
    stagePosition: stage ? getComputedStyle(stage).position : null,
    stageHeight: stage ? Math.round(stage.getBoundingClientRect().height) : null,
    scenePosition: scene ? getComputedStyle(scene).position : null,
    progressDisplay: byDisplay(progress),
    progressOpacity: progress ? getComputedStyle(progress).opacity : null,
    pageCount: pages.length,
    pagesDisplay: pages.map((p) => getComputedStyle(p).display),
    pagesPosition: pages.map((p) => getComputedStyle(p).position),
    pageTransform: pages.map((p) => getComputedStyle(p).transform),
    frontDisplay: pages.map(
      (p) => getComputedStyle(p.querySelector(".work-page__face--front")).display,
    ),
    backDisplay: pages.map(
      (p) => getComputedStyle(p.querySelector(".work-page__face--back")).display,
    ),
    cardsVisible: pages.map((p) => {
      const card = p.querySelector(".project-card");
      if (!card) return null;
      const r = card.getBoundingClientRect();
      return r.width > 100 && r.height > 100;
    }),
  };
});

await page.waitForTimeout(700);
console.log(mode.toUpperCase(), JSON.stringify(state, null, 2));
await page.screenshot({ path: `scripts/book-${mode}.png` });
await browser.close();
