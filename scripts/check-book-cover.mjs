import { chromium } from "playwright-core";

const executablePath =
  process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const launch = () => chromium.launch({ executablePath, headless: true });

const skipWebgl = async (context) => {
  await context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (typeof type === "string" && type.includes("webgl")) return null;
      return original.call(this, type, ...args);
    };
  });
};

const enterSite = async (page) => {
  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.querySelector("[data-experience-gate]")?.dataset.phase === "gate",
    { timeout: 30000 },
  );
  await page.locator('[data-role-card="recruiter"]').click();
  await page.waitForFunction(() => !document.querySelector("[data-experience-gate]"), {
    timeout: 20000,
  });
  await page.waitForTimeout(1200);
};

// ---------------------------------------------------------------- desktop 3D
{
  const browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  await skipWebgl(context);
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  await enterSite(page);

  const geometry = await page.evaluate(() => {
    const book = document.querySelector(".work-book");
    return {
      bookTop: book.getBoundingClientRect().top + window.scrollY,
      innerHeight: window.innerHeight,
    };
  });
  const start = geometry.bookTop - 88;
  const span = geometry.innerHeight * (5 * 0.9 + 0.6);

  const readState = () =>
    page.evaluate(() => {
      const cover = document.querySelector("[data-book-cover]");
      const scene = document.querySelector(".work-book__scene");
      const img = document.querySelector(".work-cover__image");
      const stage = document.querySelector(".work-book__stage");
      const pages = [...document.querySelectorAll("[data-book-page]")];
      const r = cover?.getBoundingClientRect();
      const ccs = cover ? getComputedStyle(cover) : null;
      const front = cover?.querySelector(".work-page__face--front");
      const back = cover?.querySelector(".work-page__face--back");
      return {
        activePage: document.querySelector(".work-book")?.dataset.activePage,
        sceneTransform: scene ? getComputedStyle(scene).transform : null,
        cover: cover
          ? {
              x: Math.round(r.x),
              w: Math.round(r.width),
              cx: Math.round(r.x + r.width / 2),
              zIndex: ccs.zIndex,
              frontVisibility: front ? getComputedStyle(front).visibility : null,
              backVisibility: back ? getComputedStyle(back).visibility : null,
            }
          : null,
        stageOverflow: stage ? getComputedStyle(stage).overflow : null,
        img: img
          ? {
              complete: img.complete,
              naturalWidth: img.naturalWidth,
              loading: img.getAttribute("loading"),
              displayed: getComputedStyle(img).display !== "none",
            }
          : null,
        pageZ: pages.map((p) => Number(getComputedStyle(p).zIndex)),
      };
    });

  const goto = async (progress) => {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: "instant" }),
      start + span * progress,
    );
    await page.waitForTimeout(1700);
    return readState();
  };

  const closed = await goto(0);
  console.log("CLOSED", JSON.stringify(closed, null, 2));

  await page
    .waitForFunction(
      () => {
        const img = document.querySelector(".work-cover__image");
        return img && img.complete && img.naturalWidth > 0;
      },
      { timeout: 25000 },
    )
    .then(() => console.log("COVER_IMAGE loaded"))
    .catch(() => console.log("COVER_IMAGE still not loaded"));

  const open = await goto(0.22);
  console.log(
    "OPEN",
    JSON.stringify(
      {
        activePage: open.activePage,
        sceneTransform: open.sceneTransform,
        coverZIndex: open.cover.zIndex,
        pageZ: open.pageZ,
      },
      null,
      2,
    ),
  );

  const page1 = await goto(0.33);
  console.log(
    "PAGE1_TURNING",
    JSON.stringify(
      { activePage: page1.activePage, coverZIndex: page1.cover.zIndex, pageZ: page1.pageZ },
      null,
      2,
    ),
  );

  const page2 = await goto(0.5);
  console.log(
    "PAGE2_TURNING",
    JSON.stringify(
      { activePage: page2.activePage, coverZIndex: page2.cover.zIndex, pageZ: page2.pageZ },
      null,
      2,
    ),
  );

  const last = await goto(0.98);
  console.log(
    "LAST",
    JSON.stringify(
      { activePage: last.activePage, coverZIndex: last.cover.zIndex, pageZ: last.pageZ },
      null,
      2,
    ),
  );

  const back = await goto(0.05);
  console.log(
    "BACK_NEAR_START",
    JSON.stringify(
      {
        activePage: back.activePage,
        coverZIndex: back.cover.zIndex,
        sceneTransform: back.sceneTransform,
      },
      null,
      2,
    ),
  );

  await page.screenshot({ path: "scripts/book-closed.png" });
  await goto(0.1);
  await page.screenshot({ path: "scripts/book-cover-half.png" });
  await goto(0.22);
  await page.screenshot({ path: "scripts/book-cover-open.png" });
  await goto(0.33);
  await page.screenshot({ path: "scripts/book-page1.png" });
  await goto(0.5);
  await page.screenshot({ path: "scripts/book-page2.png" });

  await browser.close();
}

