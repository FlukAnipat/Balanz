const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadSource } = require("./helpers/load-source.cjs");
const { parseCustomFood, emptyFoodFields } = loadSource("lib/custom-food");
const { initialStore, entryFood } = loadSource("lib/health");
const { healthReducer } = loadSource("lib/health-store");
const { getDaySummary, getWeekSummary } = loadSource("lib/diary");
const { restoreStore } = loadSource("lib/storage");
const { recentJournalFoods, filterJournal } = loadSource("features/food/lib/journal");
const date = "2026-12-10";
const customFood = { name: "แซนด์วิชของฉัน", kcal: 320, p: 12, c: null, f: 0 };
const entry = { id: "custom", date, meal: "มื้อเช้า", servings: 1.5, customFood };

test("calories-only input preserves unknown macros, while explicit zero remains zero", () => {
  assert.deepEqual(parseCustomFood({ ...emptyFoodFields, kcal: "0", f: "0" }), {
    name: "บันทึกแคลอรี", kcal: 0, p: null, c: null, f: 0,
  });
  assert.equal(parseCustomFood({ ...emptyFoodFields, kcal: "320", name: "  ขนม  " }).name, "ขนม");
});
test("manual food rejects blank calories, invalid numbers and unreasonable bounds", () => {
  for (const kcal of ["", " ", "-1", "NaN", "Infinity", "10001"]) {
    assert.equal(parseCustomFood({ ...emptyFoodFields, kcal }), null);
  }
  for (const p of ["-1", "1001", "abc", "Infinity"]) {
    assert.equal(parseCustomFood({ ...emptyFoodFields, kcal: "200", p }), null);
  }
  assert.equal(parseCustomFood({ ...emptyFoodFields, kcal: "200", name: "a".repeat(121) }), null);
});
test("custom and catalog foods share daily, weekly and portion calculations", () => {
  const entries = [entry, { id: "egg", date, meal: "มื้อเช้า", servings: 1, foodId: 5 }];
  const result = getDaySummary({ ...initialStore, entries }, date);
  assert.deepEqual(result.totals, { kcal: 555, p: 24, c: 1, f: 5 });
  assert.equal(result.incompleteNutrition, true);
  assert.equal(getWeekSummary(entries, date).at(-1).kcal, 555);
  assert.equal(getDaySummary({ ...initialStore, entries: [{ ...entry, customFood: { ...customFood, c: 0 } }] }, date).incompleteNutrition, false);
});
test("custom edits are immutable and do not modify other entries or repeated snapshots", () => {
  const state = { ...initialStore, entries: [entry, { ...entry, id: "repeat", customFood: { ...customFood } }] };
  const next = healthReducer(state, { type: "food/update-custom", id: entry.id, servings: 2, food: { ...customFood, name: "แก้ไขแล้ว", kcal: 200 } });
  assert.equal(next.entries[0].customFood.kcal, 200);
  assert.equal(next.entries[0].servings, 2);
  assert.equal(next.entries[1].customFood.kcal, 320);
  assert.equal(state.entries[0].customFood.name, customFood.name);
  assert.equal(healthReducer(state, { type: "food/update-custom", id: entry.id, servings: 0, food: customFood }), state);
  assert.equal(healthReducer(state, { type: "food/update-custom", id: entry.id, servings: 1, food: { ...customFood, kcal: NaN } }), state);
});
test("custom search and recent repeat include nutritional snapshots without future records", () => {
  const entries = [entry, { ...entry, id: "repeat" }, { ...entry, id: "future", date: "2026-12-11", customFood: { ...customFood, name: "พรุ่งนี้" } }];
  assert.equal(filterJournal(entries, "แซนด์วิช", "มื้อเช้า").length, 2);
  const recent = recentJournalFoods(entries, date);
  assert.equal(recent.length, 1);
  assert.deepEqual(recent[0].selection, { customFood });
  assert.deepEqual(entryFood(recent[0].selection).kcal, 320);
});
test("custom and legacy foods survive JSON persistence together; invalid snapshots are rejected", () => {
  const state = { ...initialStore, entries: [entry, { id: "egg", date, meal: "มื้อเช้า", servings: 1, foodId: 5 }] };
  assert.deepEqual(restoreStore(JSON.stringify(state)), state);
  for (const bad of [
    { ...entry, foodId: 5 },
    { ...entry, customFood: { ...customFood, p: "12" } },
    { ...entry, customFood: { ...customFood, name: "" } },
    { ...entry, customFood: { ...customFood, kcal: -1 } },
  ]) assert.throws(() => restoreStore(JSON.stringify({ ...state, entries: [bad] })));
});
test("meal rendering states unknown nutrition explicitly and escapes user food names", () => {
  const { MealList } = loadSource("features/food/components/meal-list");
  const markup = renderToStaticMarkup(React.createElement(MealList, {
    entries: [{ ...entry, customFood: { ...customFood, name: "<script>test</script>" } }],
    formatKcal: String, onAdd() {}, onRemove() {}, detailed: true,
  }));
  assert.ok(markup.includes("คาร์บ ไม่ทราบ"));
  assert.ok(markup.includes("ไขมัน 0 g"));
  assert.ok(markup.includes("480"));
  assert.ok(markup.includes("&lt;script&gt;"));
  assert.ok(!markup.includes("<script>"));
});
test("normal food form keeps optional nutrients and servings in a collapsed section", () => {
  const { FoodForm } = loadSource("features/food/components/food-form");
  const markup = renderToStaticMarkup(React.createElement(FoodForm, {
    initialMeal: "มื้อเช้า", formatKcal: String, onSave() {},
  }));
  assert.match(markup, /<details class="food-extra-details">/);
  assert.ok(markup.includes("<summary>รายละเอียดเพิ่มเติม</summary>"));
  const details = markup.slice(markup.indexOf("<details"), markup.indexOf("</details>"));
  assert.ok(details.includes("จำนวนเสิร์ฟ"));
  assert.ok(details.includes("โปรตีน"));
  assert.ok(markup.includes("แคลอรี (kcal)"));
});
