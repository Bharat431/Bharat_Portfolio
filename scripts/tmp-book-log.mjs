import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const logs = [];
const errors = [];
page.on("console", (m) => {
  if (m.text().startsWith("[book]")) logs.push(m.text());
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(e.message));

await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
await page.waitForSelector('[data-experience-gate][data-phase="gate"]', { timeout: 45000 });
await page.click('[data-role-card="client"]');
await page.waitForTimeout(4500);

const workTop = await page.evaluate(() => {
  const el = document.querySelector("#work");
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
});
await page.evaluate((top) => window.scrollTo({ top, behavior: "auto" }), workTop);
await page.waitForTimeout(700);

const count = () =>
  page.evaluate(() => ({
    count: document.querySelector(".work-book__count b")?.textContent,
    y: Math.round(window.scrollY),
  }));

// Scroll in bigger steps until the last spread is applied.
for (let i = 0; i < 16; i += 1) {
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(350);
}
await page.waitForTimeout(1500);
console.log("after fast scroll", JSON.stringify(await count()));
logs.length = 0;

// Now simulate "on the last page, scroll again" with small deliberate wheels.
for (let i = 0; i < 8; i += 1) {
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(500);
  console.log("step", i, JSON.stringify(await count()));
}
await page.waitForTimeout(1500);
console.log("--- book logs ---");
for (const line of logs) console.log(line);
console.log("errors", errors.length ? errors : "none");
await browser.close();
