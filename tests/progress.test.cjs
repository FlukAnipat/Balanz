const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadSource } = require("./helpers/load-source.cjs");
const { progressPercent } = loadSource("lib/progress");
const { ProgressRing } = loadSource("components/ui/progress-ring");

test("ring progress handles empty, partial, complete and over-target amounts", () => {
  assert.equal(progressPercent(0, 2000), 0);
  assert.equal(progressPercent(1000, 2000), 50);
  assert.equal(progressPercent(2000, 2000), 100);
  assert.equal(progressPercent(2400, 2000), 100);
});
test("invalid or negative ring values never produce NaN, Infinity or negative arcs", () => {
  for (const [value, target] of [[-100, 2000], [100, 0], [100, -1], [Infinity, 2000], [NaN, 2000]]) {
    assert.equal(progressPercent(value, target), 0);
  }
});
test("empty ring hides the rounded progress cap rather than showing fake progress", () => {
  const markup = renderToStaticMarkup(React.createElement(ProgressRing, { value: 0, target: 2000, label: "พลังงาน" }));
  assert.match(markup, /is-empty/);
  assert.match(markup, /stroke-dasharray="0 100"/);
});
test("hidden calorie setting also suppresses numeric ARIA progress values", () => {
  const markup = renderToStaticMarkup(React.createElement(ProgressRing, { value: 1500, target: 2000, label: "พลังงาน", hideValue: true }));
  assert.ok(!markup.includes("aria-valuenow"));
  assert.ok(!markup.includes("aria-valuemax"));
  assert.match(markup, /ซ่อนตัวเลข/);
});
