// Render real components to static HTML, then inspect in Chromium. No server or network.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToString } = require("react-dom/server");
const { chromium } = require("@playwright/test");
const { loadSource } = require("./helpers/load-source.cjs");

function readCSS(file) {
  const css = fs.readFileSync(file, "utf8");
  return css.replace(/^@import\s+["']([^"']+)["'];\s*$/gm, (_, relative) => readCSS(path.resolve(path.dirname(file), relative)))
    .replace(/^@import.*$/gm, "");
}

(async () => {
  const { AuthProvider } = loadSource("features/auth/auth-provider");
  const { AuthScreen } = loadSource("features/auth/auth-screen");
  const { BalanzApp } = loadSource("features/balanz/balanz-app");
  const { MoreDrawer } = loadSource("components/layout/more-drawer");
  const { FoodView } = loadSource("features/food/food-view");
  const { FoodForm } = loadSource("features/food/components/food-form");
  const { PhotoReview } = loadSource("features/food/components/photo-review");
  const { estimate, eggNutrition } = require("./helpers/photo-fixture.cjs");
  const { Dialog } = loadSource("components/ui/dialog");
  const { AppDialogs } = loadSource("features/balanz/app-dialogs");
  const { DesktopNavigation, Topbar } = loadSource("components/layout/app-navigation");
  const { getDaySummary } = loadSource("lib/diary");
  const { initialStore } = loadSource("lib/health");
  const { formatNumber } = loadSource("lib/format");
  const fixtureDate = "2026-12-09";
  const fixtureEntries = [
    { id: "fixture-1", date: fixtureDate, meal: "มื้อเช้า", foodId: 5, servings: 2 },
    { id: "fixture-2", date: fixtureDate, meal: "มื้อกลางวัน", foodId: 1, servings: 1 },
    { id: "fixture-custom", date: fixtureDate, meal: "ของว่าง", servings: 1.5, customFood: { name: "อาหารที่พิมพ์เองชื่อยาว".repeat(5), kcal: 220, p: null, c: null, f: 0 } },
  ];
  const noAction = () => {};
  const foodFixture = React.createElement("div", { className: "app" },
    React.createElement(DesktopNavigation, { tab: "food", onTabChange: noAction, open: noAction }),
    React.createElement("div", { className: "main-wrap" },
      React.createElement(Topbar, { tab: "food", name: "คุณ", dark: false, toggleTheme: noAction, open: noAction, showDrawer: noAction }),
      React.createElement("main", null, React.createElement(FoodView, {
        summary: getDaySummary({ ...initialStore, entries: fixtureEntries }, fixtureDate),
        allEntries: fixtureEntries, date: fixtureDate, configured: false, formatKcal: formatNumber,
        onAdd: noAction, onRemove: noAction, onCamera: noAction, onGoal: noAction, onUpdate: noAction, onQuickAdd: noAction,
      })),
    ),
  );
  const { MobileNavigation } = loadSource("components/layout/app-navigation");
  const { ProgressView } = loadSource("features/progress/progress-view");
  const progressStore = {
    ...initialStore, entries: fixtureEntries,
    weights: [{ date: fixtureDate, value: 60.2 }],
    exercises: [{ id: "exercise-fixture", date: fixtureDate, name: "เดินเร็ว", minutes: 25, kcal: 108 }],
    steps: { [fixtureDate]: { date: fixtureDate, steps: 6500, source: "manual", updatedAt: `${fixtureDate}T12:00:00Z` } },
  };
  const progressFixture = React.createElement("div", { className: "app" },
    React.createElement(DesktopNavigation, { tab: "progress", onTabChange: noAction, open: noAction }),
    React.createElement("div", { className: "main-wrap" },
      React.createElement(Topbar, { tab: "progress", name: "คุณ", dark: false, toggleTheme: noAction, open: noAction, showDrawer: noAction }),
      React.createElement("main", null, React.createElement(ProgressView, {
        store: progressStore, summary: getDaySummary(progressStore, fixtureDate), date: fixtureDate,
        formatKcal: formatNumber, open: noAction, onSelectDate: noAction, onShowFood: noAction,
      })),
    ),
    React.createElement(MobileNavigation, { tab: "progress", onTabChange: noAction, open: noAction, showDrawer: noAction, drawerOpen: false }),
  );
  const css = readCSS(path.resolve("app/globals.css"));
  const dialogFixture = modal => React.createElement(AuthProvider, null,
    React.createElement(BalanzApp),
    React.createElement(AppDialogs, {
      modal, store: progressStore, summary: getDaySummary(progressStore, fixtureDate), date: fixtureDate,
      meal: "มื้อเช้า", setMeal: noAction, formatKcal: formatNumber, dispatch: noAction,
      close: noAction, open: noAction, notify: noAction,
    }));
  const scenarios = {
    login: React.createElement(AuthProvider, null, React.createElement(AuthScreen)),
    signup: React.createElement(AuthProvider, null, React.createElement(AuthScreen, { initialMode: "signup" })),
    forgot: React.createElement(AuthProvider, null, React.createElement(AuthScreen, { initialMode: "forgot" })),
    dashboard: React.createElement(AuthProvider, null, React.createElement(BalanzApp)),
    manualFood: React.createElement(AuthProvider, null, React.createElement(BalanzApp), React.createElement(Dialog, { title: "เพิ่มอาหาร", close: noAction },
      React.createElement(FoodForm, { initialMeal: "มื้อเช้า", formatKcal: formatNumber, onSave: noAction }))),
    photoReview: React.createElement(AuthProvider, null, React.createElement(BalanzApp), React.createElement(Dialog, { title: "ตรวจอาหารทั้งจาน", close: noAction },
      React.createElement(PhotoReview, { initialMeal: "มื้อเช้า", formatKcal: formatNumber, onConfirm: noAction, analysis: {
        scene: "ข้าวขาหมู พร้อมผัก น้ำจิ้ม และไข่ต้มหนึ่งฟอง", coverage: "partial", warnings: ["ตรวจปริมาณข้าวที่อยู่ใต้เนื้อหมูด้วย"],
        items: [
          { name: "ข้าวขาหมูรวมผักและน้ำจิ้ม ไม่รวมไข่", foodId: 0, servings: 1, confidence: "medium", portion: "หนึ่งจาน", portionConfidence: "low", nutrition: estimate() },
          { name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "high", portion: "หนึ่งฟองผ่าสองซีก", portionConfidence: "low", nutrition: eggNutrition },
        ],
      } }))),
    food: React.createElement(AuthProvider, null, foodFixture, React.createElement(MobileNavigation, { tab: "food", onTabChange: noAction, open: noAction, showDrawer: noAction, drawerOpen: false })),
    progress: React.createElement(AuthProvider, null, progressFixture),
    profileForm: dialogFixture("profile"),
    exerciseForm: dialogFixture("exercise"),
    stepsForm: dialogFixture("health"),
    weightForm: dialogFixture("weight"),
    privacy: dialogFixture("help"),
    account: dialogFixture("account"),
    drawer: React.createElement(AuthProvider, null, React.createElement(BalanzApp), React.createElement(MoreDrawer, {
      close() {}, open() {}, theme: "light", setTheme() {},
    })),
  };
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/*", route => route.abort());
    for (const [scenario, component] of Object.entries(scenarios)) {
      const markup = renderToString(component);
      for (const width of [320, 390, 768, 820, 1024, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const theme of ["light", "dark"]) {
          await page.setContent(`<!doctype html><html lang="th" data-theme="${theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${markup}</body></html>`);
          await page.locator('img[src^="/icon.svg"]').evaluateAll((images, svg) => {
            // Static layout tests intentionally block networking; embed the actual local SVG.
            for (const image of images) image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
          }, fs.readFileSync(path.resolve("public/icon.svg"), "utf8"));
          const layout = await page.evaluate(() => {
            const bottom = document.querySelector(".bottom-nav");
            const desktop = document.querySelector(".desktop-nav");
            const drawer = document.querySelector(".left-drawer")?.getBoundingClientRect();
            return {
              width: document.documentElement.scrollWidth, viewport: innerWidth,
              bottomNav: bottom ? getComputedStyle(bottom).display !== "none" : false,
              desktopNav: desktop ? getComputedStyle(desktop).display !== "none" : false,
              accent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
              drawerLeft: drawer?.left, drawerWidth: drawer?.width,
            };
          });
          assert.ok(layout.width <= layout.viewport, `${scenario}/${width}/${theme}: overflow (${layout.width}px)`);
          if (!["login", "signup", "forgot"].includes(scenario)) {
            assert.equal(layout.bottomNav, width <= 768);
            assert.equal(layout.desktopNav, width > 768);
          }
          if (scenario === "signup") {
            const consent = await page.evaluate(() => {
              const input = document.querySelector('.consent-checkbox input').getBoundingClientRect();
              const text = document.querySelector('.consent-copy').getBoundingClientRect();
              return { width: input.width, height: input.height, textWidth: text.width, textHeight: text.height };
            });
            assert.ok(consent.width <= 20 && consent.height <= 20, `Checkbox stretched at ${width}px`);
            assert.ok(consent.textWidth >= 150, `Consent copy squeezed at ${width}px`);
            assert.ok(consent.textHeight < 180, `Consent copy wrapping into a vertical column at ${width}px`);
          }
          if (scenario === "drawer") {
            assert.equal(layout.drawerLeft, 0, "Drawer must attach to LEFT edge");
            assert.ok(layout.drawerWidth <= width);
          }
          assert.equal(layout.accent, theme === "dark" ? "#8ebcff" : "#2f6dca");
          if (process.argv.includes("--screenshots") && [390, 1440].includes(width)) {
            const directory = path.join(process.env.LOCALAPPDATA, "Temp", "opencode", "balanz-ui");
            fs.mkdirSync(directory, { recursive: true });
            await page.screenshot({ path: path.join(directory, `${scenario}-${width}-${theme}.png`), fullPage: true, animations: "disabled" });
          }
          console.log(`PASS ${scenario} ${width}px ${theme}: layout, navigation, palette`);
        }
      }
    }
    // Test the actual visual effects, not just their CSS declarations.
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setContent(`<html lang="th"><head><style>${css}</style></head><body>${renderToString(scenarios.dashboard)}</body></html>`);
    const depth = await page.locator(".remaining > .progress-ring").evaluate(element => ({
      surface: getComputedStyle(element, "::before").content,
      shadow: getComputedStyle(element, "::before").boxShadow,
      entrance: getComputedStyle(document.querySelector(".energy-card")).animationName,
    }));
    assert.notEqual(depth.surface, "none");
    assert.notEqual(depth.shadow, "none");
    assert.equal(depth.entrance, "depth-arrive");
    const add = page.locator(".quick-actions .button.primary");
    await add.hover();
    await page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
    const hover = await add.evaluate(element => getComputedStyle(element).transform);
    assert.notEqual(hover, "none", "Desktop buttons should lift on hover");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const reduced = await page.locator(".energy-card").evaluate(element => ({
      animation: getComputedStyle(element).animationName,
      transition: getComputedStyle(document.querySelector(".quick-actions .button")).transitionDuration,
    }));
    assert.equal(reduced.animation, "none");
    assert.equal(reduced.transition, "0s");
    console.log("PASS 3D ring depth, desktop button lift, entrance effects and reduced-motion accessibility");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
