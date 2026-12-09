const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./helpers/load-ts.cjs");
const { parseStepImport } = loadTs("steps");
const { parseSuggestions } = loadTs("vision");
test("step import validates and deduplicates daily totals", () => {
  const result = parseStepImport({ version: 1, days: [{ date: "2026-12-01", steps: 4000 }, { date: "2026-12-01", steps: 6500 }] }, "2026-12-09");
  assert.equal(result.length, 1);
  assert.equal(result[0].steps, 6500);
  assert.equal(result[0].source, "import");
});
test("step import rejects invalid dates, future dates and invalid step counts", () => {
  for (const day of [
    { date: "2026-02-30", steps: 10 },
    { date: "2026-12-10", steps: 10 },
    { date: "2026-12-01", steps: -1 },
    { date: "2026-12-01", steps: 100001 },
    { date: "2026-12-01", steps: 1.5 },
    { date: "2026-12-01", steps: "6500" },
  ]) assert.throws(() => parseStepImport({ version: 1, days: [day] }, "2026-12-09"));
});
test("invalid import cannot partially apply valid days", () => {
  assert.throws(() => parseStepImport({ version: 1, days: [{ date: "2026-12-01", steps: 20 }, { date: "bad", steps: 20 }] }, "2026-12-09"));
});
test("vision accepts known foods and marks unmatched food with zero", () => {
  assert.equal(parseSuggestions({ items: [{ name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "medium" }] })[0].foodId, 5);
  assert.equal(parseSuggestions({ items: [{ name: "อาหารนอกฐาน", foodId: 0, servings: 1, confidence: "low" }] })[0].foodId, 0);
});
test("vision rejects invented IDs, invalid portions and empty responses", () => {
  for (const value of [{items:[]}, {items:[{name:"test",foodId:999,servings:1,confidence:"high"}]}, {items:[{name:"test",foodId:5,servings:100,confidence:"high"}]}]) {
    assert.throws(() => parseSuggestions(value));
  }
});
