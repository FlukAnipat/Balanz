const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadSource } = require("./helpers/load-source.cjs");
const { filterJournal, recentJournalFoods } = loadSource("features/food/lib/journal");
const { healthReducer } = loadSource("lib/health-store");
const { initialStore } = loadSource("lib/health");
const entries = [
  { id: "a", date: "2026-12-09", meal: "มื้อเช้า", foodId: 5, servings: 1 },
  { id: "b", date: "2026-12-09", meal: "มื้อกลางวัน", foodId: 2, servings: 1 },
  { id: "c", date: "2026-12-09", meal: "มื้อเย็น", foodId: 5, servings: 2 },
];

test("journal search and meal filters combine without mutating records", () => {
  assert.equal(filterJournal(entries, "", "all").length, 3);
  assert.deepEqual(filterJournal(entries, "  ไข่ต้ม  ", "มื้อเช้า").map(entry => entry.id), ["a"]);
  assert.equal(filterJournal(entries, "ไข่ต้ม", "มื้อกลางวัน").length, 0);
  assert.equal(entries.length, 3);
});
test("recent foods are unique, preserve last-recorded order, and exclude future dates", () => {
  const recent = recentJournalFoods([...entries, { ...entries[0], id: "future", date: "2026-12-10", foodId: 8 }], "2026-12-09");
  assert.deepEqual(recent.map(food => food.id), [5, 2]);
});
test("editing servings updates only the selected item", () => {
  const state = { ...initialStore, entries };
  const updated = healthReducer(state, { type: "food/update-servings", id: "a", servings: 1.5 });
  assert.equal(updated.entries[0].servings, 1.5);
  assert.equal(updated.entries[1].servings, 1);
  assert.equal(state.entries[0].servings, 1);
});
test("invalid serving edits leave the diary untouched", () => {
  const state = { ...initialStore, entries };
  for (const servings of [0, -1, NaN, Infinity, 11]) {
    assert.equal(healthReducer(state, { type: "food/update-servings", id: "a", servings }), state);
  }
});
