// Inspect built static HTML without starting a dev or production server.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("@playwright/test");

(async () => {
  const source = path.resolve(".next/server/app/index.html");
  if (!fs.existsSync(source)) throw new Error("Run npm run build first.");
  const css = fs.readFileSync("app/globals.css", "utf8").replace(/^@import.*$/gm, "");
  const html = fs.readFileSync(source, "utf8")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<link\b[^>]*>/gi, "")
    .replace("</head>", `<style>${css}</style></head>`);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // No outbound requests or live provider calls.
    await page.route("**/*", route => route.abort());
    for (const width of [320, 390, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const theme of ["light", "dark"]) {
        await page.setContent(html);
        await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
        const layout = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          viewport: innerWidth,
          bottomNav: getComputedStyle(document.querySelector(".bottom-nav")).display !== "none",
          desktopNav: getComputedStyle(document.querySelector(".desktop-nav")).display !== "none",
          accent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
        }));
        assert.ok(layout.width <= layout.viewport, `${width}/${theme}: horizontal overflow (${layout.width}px)`);
        assert.equal(layout.bottomNav, width <= 768);
        assert.equal(layout.desktopNav, width > 768);
        assert.equal(layout.accent, theme === "dark" ? "#b4abff" : "#6255ce");
        console.log(`PASS ${width}px ${theme}: no overflow, expected navigation and palette`);
      }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
