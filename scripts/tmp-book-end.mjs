import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-experience-gate][data-phase="gate"]', { timeout: 45000 });
await page.click('[data-role-card="client"]');
await page.waitForTimeout(4500);

const workTop = await page.evaluate(() => {
  const el = document.querySelector("#work");
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
});
await page.evaluate((top) => window.scrollTo({ top, behavior: "auto" }), workTop);
await page.waitForTimeout(800);

const readState = () =>
  page.evaluate(() => {
    const track = document.querySelector(".work-flipbook-track");
    const rect = track?.getBoundingClientRect();
    const scrollable = Math.max((track?.offsetHeight ?? 0) - window.innerHeight, 1);
    const progress = rect ? Math.min(Math.max(-rect.top / scrollable, 0), 1) : 0;
    const spread = Math.min(
      Math.max(Math.floor(progress * 6), 0),
      5,
    );
    return {
      y: Math.round(window.scrollY),
      trackTop: rect ? Math.round(rect.top) : null,
      progress: Number(progress.toFixed(3)),
      spread,
      count: document.querySelector(".work-book__count b")?.textContent,
      caption: document.querySelector(".work-book__caption")?.textContent?.trim(),
      items: [...document.querySelectorAll(".portfolio-flipbook .stf__item")].slice(0, 12).map((it) => {
        const cs = getComputedStyle(it);
        return {
          transform: cs.transform === "none" ? "none" : cs.transform.slice(0, 34),
          z: cs.zIndex,
        };
      }),
    };
  });

console.log("start", JSON.stringify(await readState()));

for (let i = 0; i < 28; i += 1) {
  await page.mouse.wheel(0, 260);
  await page.waitForTimeout(420);
  const s = await readState();
  console.log(i, JSON.stringify(s));
}

console.log("errors", errors.length ? errors : "none");
await browser.close();
