import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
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

const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const page = await context.newPage();
page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log("CONSOLE", m.text());
});
await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });

for (let i = 0; i < 20; i += 1) {
  await page.waitForTimeout(500);
  const state = await page.evaluate(() => ({
    phase: document.querySelector("[data-experience-gate]")?.dataset.phase ?? null,
    progress: document.querySelector("[data-experience-gate]")?.dataset.progress ?? null,
    intro: document.documentElement.dataset.intro ?? null,
    roleCard: !!document.querySelector('[data-role-card="recruiter"]'),
    locked: document.documentElement.classList.contains("intro-locked"),
  }));
  console.log(i * 500, JSON.stringify(state));
  if (state.phase === "gate") break;
}

await page.screenshot({ path: "scripts/debug-mobile-gate.png" });
await browser.close();
