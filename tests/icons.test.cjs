const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadSource } = require("./helpers/load-source.cjs");
const { foods, activities } = loadSource("lib/health");
const { FoodIcon, MealIcon, ActivityIcon } = loadSource("components/icons/domain-icons");

test("all starter foods use semantic SVG icon names, not emoji data", () => {
  for (const food of foods) {
    assert.equal(typeof food.icon, "string");
    assert.equal("emoji" in food, false);
    const markup = renderToStaticMarkup(React.createElement(FoodIcon, { name: food.icon }));
    assert.match(markup, /<svg/);
    assert.match(markup, /stroke-width="1.7"/);
    assert.match(markup, /aria-hidden="true"/);
  }
});
test("meal and activity badges render SVG consistently", () => {
  for (const meal of ["มื้อเช้า", "มื้อกลางวัน", "มื้อเย็น", "ของว่าง"]) {
    assert.match(renderToStaticMarkup(React.createElement(MealIcon, { meal })), /<svg/);
  }
  for (const activity of activities) {
    assert.equal("emoji" in activity, false);
    assert.match(renderToStaticMarkup(React.createElement(ActivityIcon, { name: activity.icon })), /<svg/);
  }
});
test("unknown food and activity icon names fall back to a neutral SVG", () => {
  assert.match(renderToStaticMarkup(React.createElement(FoodIcon, { name: "unknown" })), /<svg/);
  assert.match(renderToStaticMarkup(React.createElement(ActivityIcon, { name: "unknown" })), /<svg/);
});
test("application source contains no emoji presentation characters", () => {
  const root = path.resolve(__dirname, "..");
  const extensions = new Set([".ts", ".tsx", ".css", ".svg", ".webmanifest"]);
  const violations = [];
  function scan(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) { scan(filename); continue; }
      if (!extensions.has(path.extname(filename))) continue;
      // Copyright / trademark text is normal typography, not pictorial decoration.
      const text = fs.readFileSync(filename, "utf8").replace(/[©®™]/g, "");
      if (/[\p{Extended_Pictographic}\uFE0F\u20E3]/u.test(text)) violations.push(path.relative(root, filename));
    }
  }
  for (const directory of ["app", "components", "features", "hooks", "lib", "public"]) scan(path.join(root, directory));
  assert.deepEqual(violations, [], "Use an SVG icon component instead of emoji in application source.");
});
