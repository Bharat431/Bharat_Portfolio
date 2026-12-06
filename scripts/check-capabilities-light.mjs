import { chromium } from "playwright-core";

const executablePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const launch = (options = {}) =>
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
    ...options,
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
  await page.waitForTimeout(800);
};

const inspect = async (page) =>
  page.evaluate(() => {
    const section = document.querySelector("#capabilities");
    const layer = section.querySelector(".cap-cursor-light");
    const container = section.querySelector(":scope > .container-x");
    const firstCard = section.querySelector(".cap-card");
    const after = getComputedStyle(firstCard, "::after");
    const before = getComputedStyle(firstCard, "::before");
    const sectionStyle = getComputedStyle(section);
    return {
      sectionPosition: sectionStyle.position,
      sectionOverflow: sectionStyle.overflow,
      layer: {
        exists: !!layer,
        position: getComputedStyle(layer).position,
        pointerEvents: getComputedStyle(layer).pointerEvents,
        zIndex: getComputedStyle(layer).zIndex,
        opacity: getComputedStyle(layer).opacity,
        background: getComputedStyle(layer).backgroundImage,
      },
      containerZ: getComputedStyle(container).zIndex,
      mx: section.style.getPropertyValue("--mx"),
      my: section.style.getPropertyValue("--my"),
      lightOpacityVar: section.style.getPropertyValue("--light-opacity"),
      cardMx: firstCard.style.getPropertyValue("--card-mx"),
      cardMy: firstCard.style.getPropertyValue("--card-my"),
      afterOpacity: after.opacity,
      afterDisplay: after.display,
      beforeOpacity: before.opacity,
      beforeDisplay: before.display,
      cards: section.querySelectorAll(".cap-card").length,
      techs: section.querySelectorAll(".stack-badge").length,
      titles: [...section.querySelectorAll(".cap-card__title")].map((el) =>
        el.textContent.trim(),
      ),
      firstTech: section.querySelector(".stack-badge__name")?.textContent,
      lastTech: [
        ...section.querySelectorAll(".stack-badge__name"),
      ].pop()?.textContent,
      docScrollW: document.documentElement.scrollWidth,
      viewportW: window.innerWidth,
    };
  });

const errors = [];
const watch = (page) => {
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
};

// desktop --------------------------------------------------------------
const desktopBrowser = await launch();
const desktop = await desktopBrowser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await desktop.newPage();
watch(page);
await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await enterPortfolio(page);

await page.locator(".cap-grid").scrollIntoViewIfNeeded();
await page.waitForTimeout(700);

const before = await inspect(page);
const cardBox = await page.locator(".cap-card").nth(1).boundingBox();
const target = {
  x: cardBox.x + cardBox.width * 0.6,
  y: cardBox.y + cardBox.height * 0.35,
};
await page.mouse.move(target.x, target.y, { steps: 12 });
await page.waitForTimeout(900);
const on = await inspect(page);
await page.screenshot({ path: "scripts/cap-light-on.png" });

await page.mouse.move(720, 40, { steps: 14 });
await page.waitForTimeout(800);
const off = await inspect(page);

// mobile ---------------------------------------------------------------
const mobileBrowser = await launch();
const mobile = await mobileBrowser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const mobilePage = await mobile.newPage();
watch(mobilePage);
await mobilePage.goto("http://localhost:3000", {
  waitUntil: "domcontentloaded",
});
await enterPortfolio(mobilePage);
await mobilePage.locator(".cap-grid").scrollIntoViewIfNeeded();
await mobilePage.waitForTimeout(500);
const mobileState = await mobilePage.evaluate(() => {
  const section = document.querySelector("#capabilities");
  const layer = section.querySelector(".cap-cursor-light");
  const card = section.querySelector(".cap-card");
  return {
    layerDisplay: getComputedStyle(layer).display,
    layerOpacity: getComputedStyle(layer).opacity,
    afterDisplay: getComputedStyle(card, "::after").display,
    beforeDisplay: getComputedStyle(card, "::before").display,
    sectionOverflow: getComputedStyle(section).overflow,
    cards: section.querySelectorAll(".cap-card").length,
    techs: section.querySelectorAll(".stack-badge").length,
  };
});
await mobileBrowser.close();

// reduced motion -------------------------------------------------------
const reducedBrowser = await launch();
const reduced = await reducedBrowser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const reducedPage = await reduced.newPage();
watch(reducedPage);
await reducedPage.goto("http://localhost:3000", {
  waitUntil: "domcontentloaded",
});
await enterPortfolio(reducedPage);
await reducedPage.locator(".cap-grid").scrollIntoViewIfNeeded();
await reducedPage.waitForTimeout(400);
const reducedState = await reducedPage.evaluate(() => {
  const section = document.querySelector("#capabilities");
  const layer = section.querySelector(".cap-cursor-light");
  const card = section.querySelector(".cap-card");
  return {
    layerDisplay: getComputedStyle(layer).display,
    afterDisplay: getComputedStyle(card, "::after").display,
    beforeDisplay: getComputedStyle(card, "::before").display,
  };
});
await reducedBrowser.close();

await desktopBrowser.close();

console.log(
  JSON.stringify({ before, on, off, mobileState, reducedState, errors }, null, 2),
);
