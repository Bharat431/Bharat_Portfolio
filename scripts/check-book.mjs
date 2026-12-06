import { chromium } from "playwright-core";

const executablePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const launch = () =>
  chromium.launch({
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
  await page.waitForSelector("[data-experience-gate]", { timeout: 60000 });
  await page.locator('[data-role-card="recruiter"]').click({ timeout: 90000 });
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.intro === "complete" &&
      !document.querySelector("[data-experience-gate]"),
    null,
    { timeout: 60000 },
  );
  await page.waitForTimeout(900);
};

const readBook = async (page) =>
  page.evaluate(() => {
    const book = document.querySelector("[data-work-book]");
    if (!book) return { missing: true };
    const style = getComputedStyle(book);
    const pages = [...book.querySelectorAll("[data-book-page]")].map((page) => {
      const cs = getComputedStyle(page);
      return {
        transform: cs.transform,
        zIndex: cs.zIndex,
        active: page.classList.contains("is-active"),
        rect: {
          top: +page.getBoundingClientRect().top.toFixed(1),
          left: +page.getBoundingClientRect().left.toFixed(1),
          width: +page.getBoundingClientRect().width.toFixed(1),
          height: +page.getBoundingClientRect().height.toFixed(1),
        },
      };
    });
    return {
      position: style.position,
      pinnedClass: book.closest(".pin-spacer") ? true : false,
      activePage: book.dataset.activePage,
      count: book.querySelector(".work-book__count")?.textContent?.trim(),
      caption: book.querySelector(".work-book__caption")?.textContent?.trim(),
      dotActive: [
        ...book.querySelectorAll(".work-book__dot"),
      ].filter((dot) => dot.classList.contains("is-active")).length,
      pages,
    };
  });

const scrollInfo = async (page) =>
  page.evaluate(() => {
    const book = document.querySelector("[data-work-book]");
    const spacer = book?.closest(".pin-spacer") ?? book?.parentElement;
    return {
      docHeight: document.documentElement.scrollHeight,
      viewport: window.innerHeight,
      spacerTop: spacer ? spacer.getBoundingClientRect().top + window.scrollY : 0,
      spacerHeight: spacer?.offsetHeight ?? 0,
      bookHeight: book?.offsetHeight ?? 0,
      scrollY: window.scrollY,
    };
  });

const errors = [];
const watch = (page) => {
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
};

// ---------------------------------------------------------------- desktop
const desktopBrowser = await launch();
const desktopContext = await desktopBrowser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await desktopContext.newPage();
watch(page);

await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await enterPortfolio(page);

const info = await scrollInfo(page);
const start = Math.round(info.spacerTop - 88);
const distance = Math.round(info.spacerHeight - info.bookHeight);
const samples = [];

for (const fraction of [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1]) {
  const top = Math.round(start + distance * fraction);
  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(1700);
  const state = await readBook(page);
  samples.push({ fraction, scrollY: top, ...state });
  if (fraction === 0.1 || fraction === 0.5) {
    await page.screenshot({
      path: `scripts/book-${String(fraction).replace(".", "-")}.png`,
    });
  }
}

// Reverse: go back to the top page from the end.
await page.evaluate((y) => window.scrollTo(0, y), start);
await page.waitForTimeout(1900);
const reverse = await readBook(page);

// Dot navigation: click page 4 and see where it lands.
await page.locator(".work-book__dot").nth(3).click();
await page.waitForTimeout(2200);
const dotJump = await readBook(page);
await desktopBrowser.close();

// ---------------------------------------------------------------- mobile
const mobileBrowser = await launch();
const mobileContext = await mobileBrowser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const mobilePage = await mobileContext.newPage();
watch(mobilePage);
await mobilePage.goto("http://localhost:3000", {
  waitUntil: "domcontentloaded",
});
await enterPortfolio(mobilePage);

const mobile = await mobilePage.evaluate(() => {
  const book = document.querySelector("[data-work-book]");
  const stage = book.querySelector(".work-book__stage");
  const pagesRoot = book.querySelector(".work-book__pages");
  const pages = [...book.querySelectorAll("[data-book-page]")];
  return {
    perspective: getComputedStyle(stage).perspective,
    pagesDisplay: getComputedStyle(pagesRoot).display,
    progressDisplay: getComputedStyle(
      book.querySelector(".work-book__progress"),
    ).display,
    backDisplay: getComputedStyle(
      book.querySelector(".work-page__face--back"),
    ).display,
    transforms: pages.map((page) => getComputedStyle(page).transform),
    tops: pages.map((page) => Math.round(page.getBoundingClientRect().top)),
    heights: pages.map((page) => Math.round(page.getBoundingClientRect().height)),
    pageCount: pages.length,
  };
});

await mobilePage.evaluate(() => {
  document.querySelector("#work")?.scrollIntoView();
});
await mobilePage.waitForTimeout(700);
await mobilePage.screenshot({ path: "scripts/book-mobile.png", fullPage: false });
await mobileBrowser.close();

// ---------------------------------------------------------------- reduced motion
const reducedBrowser = await launch();
const reducedContext = await reducedBrowser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const reducedPage = await reducedContext.newPage();
watch(reducedPage);
await reducedPage.goto("http://localhost:3000", {
  waitUntil: "domcontentloaded",
});
await enterPortfolio(reducedPage);

const reduced = await reducedPage.evaluate(() => {
  const book = document.querySelector("[data-work-book]");
  const stage = book.querySelector(".work-book__stage");
  const pagesRoot = book.querySelector(".work-book__pages");
  return {
    perspective: getComputedStyle(stage).perspective,
    pagesDisplay: getComputedStyle(pagesRoot).display,
    progressDisplay: getComputedStyle(
      book.querySelector(".work-book__progress"),
    ).display,
    backDisplay: getComputedStyle(
      book.querySelector(".work-page__face--back"),
    ).display,
    transforms: [...book.querySelectorAll("[data-book-page]")].map(
      (page) => getComputedStyle(page).transform,
    ),
  };
});
await reducedBrowser.close();

console.log(
  JSON.stringify(
    {
      info,
      start,
      distance,
      samples,
      reverse: {
        activePage: reverse.activePage,
        transforms: reverse.pages.map((p) => p.transform),
      },
      dotJump: {
        activePage: dotJump.activePage,
        caption: dotJump.caption,
      },
      mobile,
      reduced,
      errors,
    },
    null,
    2,
  ),
);
