import { chromium } from "playwright-core";

const executablePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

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

const enterPortfolio = async (page) => {
  await page.waitForSelector("[data-experience-gate]", { timeout: 20000 });
  await page.waitForFunction(
    () =>
      document.querySelector("[data-experience-gate]")?.dataset.phase ===
      "gate",
    null,
    { timeout: 25000 },
  );
  await page.locator('[data-role-card="recruiter"]').click();
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.intro === "complete" &&
      !document.querySelector("[data-experience-gate]"),
    null,
    { timeout: 25000 },
  );
  await page.waitForTimeout(700);
};

const measure = async (page) =>
  page.evaluate(() => {
    const book = document.querySelector("[data-work-book]");
    const root = document.documentElement;
    const pages = [...book.querySelectorAll("[data-book-page]")];

    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: +r.top.toFixed(1),
        bottom: +r.bottom.toFixed(1),
        left: +r.left.toFixed(1),
        right: +r.right.toFixed(1),
        w: +r.width.toFixed(1),
        h: +r.height.toFixed(1),
      };
    };

    const overflow = (el) => {
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        clientH: el.clientHeight,
        scrollH: el.scrollHeight,
        clientW: el.clientWidth,
        scrollW: el.scrollWidth,
        overflowY: el.scrollHeight - el.clientHeight,
        overflowX: el.scrollWidth - el.clientWidth,
        display: cs.display,
        visibility: cs.visibility,
        opacity: cs.opacity,
      };
    };

    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      docScrollW: root.scrollWidth,
      bodyScrollW: document.body.scrollWidth,
      stage: box(book.querySelector(".work-book__stage")),
      coverTitle: box(book.querySelector(".work-book__cover-title")),
      cover: overflow(book.querySelector(".work-book__cover")),
      front: overflow(pages[0].querySelector(".work-page__face--front")),
      card: overflow(pages[0].querySelector(".project-card")),
      cardContent: overflow(pages[0].querySelector(".project-card__content")),
      footer: box(pages[0].querySelector(".project-card__footer")),
      faceBox: box(pages[0].querySelector(".work-page__face--front")),
      back: overflow(pages[0].querySelector(".work-page__face--back")),
      verso: overflow(pages[0].querySelector(".work-verso")),
      backCopy: box(pages[0].querySelector(".work-verso__copy")),
      backFooter: box(pages[0].querySelector(".work-verso__footer")),
      progress: box(book.querySelector(".work-book__progress")),
      pageHeights: pages.map((p) => Math.round(p.getBoundingClientRect().height)),
    };
  });

const sizes = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 900, height: 800 },
  { width: 769, height: 820 },
];

const results = [];

for (const size of sizes) {
  const context = await browser.newContext({ viewport: size });
  const page = await context.newPage();
  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
  await enterPortfolio(page);
  const data = await measure(page);
  results.push({ size, ...data });
  await context.close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
