const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./helpers/load-ts.cjs");
const { initialStore } = loadTs("health");
const { healthReducer } = loadTs("health-store");
const { getDaySummary, getWeekSummary, getWeightSeries, sumNutrition } = loadTs("diary");
const { restoreStore } = loadTs("storage");
const { offsetDate } = loadTs("format");
const date = "2026-12-09";
const egg = { id: "food-1", date, meal: "มื้อเช้า", foodId: 5, servings: 2 };

test("food state transitions do not mutate the previous store", () => {
  const original = structuredClone(initialStore);
  const next = healthReducer(original, { type: "food/add", entries: [egg] });
  assert.equal(original.entries.length, 0);
  assert.equal(next.entries.length, 1);
  assert.equal(healthReducer(next, { type: "food/remove", id: egg.id }).entries.length, 0);
});
test("meal totals share a single nutrition calculation", () => {
  assert.deepEqual(sumNutrition([egg]), { kcal: 150, p: 12, c: 2, f: 10 });
});
test("daily summary filters dates and does not add activity calories to targets", () => {
  const store = {
    ...initialStore,
    entries: [egg, { ...egg, id: "other", date: "2026-12-08" }],
    exercises: [{ id: "run", date, name: "วิ่ง", minutes: 30, kcal: 240 }],
    weights: [{ date: "2026-12-08", value: 60 }, { date: "2026-12-10", value: 59 }],
  };
  const result = getDaySummary(store, date);
  assert.equal(result.entries.length, 1);
  assert.equal(result.totals.kcal, 150);
  assert.equal(result.burned, 240);
  assert.equal(result.target.kcal, getDaySummary(initialStore, date).target.kcal);
  assert.deepEqual(result.weights, [{ date: "2026-12-08", value: 60 }]);
});
test("water cannot become negative and stays isolated by date", () => {
  const store = healthReducer(initialStore, { type: "water/change", date, amount: 250 });
  const next = healthReducer(store, { type: "water/change", date, amount: -500 });
  assert.equal(store.water[date], 250);
  assert.equal(next.water[date], 0);
  assert.equal(next.water["2026-12-08"], undefined);
});
test("saving a weight replaces that calendar day's value, without changing profile goals", () => {
  const first = healthReducer(initialStore, { type: "weight/save", weight: { date, value: 60 } });
  const next = healthReducer(first, { type: "weight/save", weight: { date, value: 59.8 } });
  assert.deepEqual(next.weights, [{ date, value: 59.8 }]);
  assert.deepEqual(next.profile, initialStore.profile);
});
test("step totals replace, never add, and can be deleted", () => {
  const day = { date, steps: 6500, source: "import", updatedAt: "2026-12-09T12:00:00Z" };
  const first = healthReducer(initialStore, { type: "steps/save", days: [day] });
  const next = healthReducer(first, { type: "steps/save", days: [{ ...day, steps: 7000 }] });
  assert.equal(next.steps[date].steps, 7000);
  assert.equal(first.steps[date].steps, 6500);
  assert.equal(healthReducer(next, { type: "steps/remove", date }).steps[date], undefined);
});
test("week summary distinguishes missing logs from logged food", () => {
  const week = getWeekSummary([egg], date);
  assert.equal(week.length, 7);
  assert.equal(week[0].date, "2026-12-03");
  assert.equal(week[0].logged, false);
  assert.equal(week[6].logged, true);
  assert.equal(week[6].kcal, 150);
});
test("EWMA sorts and limits records without mutating the original weights", () => {
  const weights = [{ date, value: 58 }, { date: "2026-12-08", value: 60 }];
  const series = getWeightSeries(weights);
  assert.equal(series[0].value, 60);
  assert.equal(series[1].trend, 59.2);
  assert.equal(weights[0].date, date);
  assert.deepEqual(getWeightSeries(weights.slice(0, 1)), []);
});
test("old saved data gains defaults while keeping entries, weights and preferences", () => {
  const old = { ...initialStore, profile: { ...initialStore.profile, name: "มายด์" }, entries: [egg] };
  delete old.steps;
  const result = restoreStore(JSON.stringify(old));
  assert.deepEqual(result.steps, {});
  assert.deepEqual(result.entries, [egg]);
  assert.equal(result.profile.name, "มายด์");
});
test("invalid persisted data is rejected instead of treated as a valid empty account", () => {
  assert.throws(() => restoreStore("{"));
  assert.throws(() => restoreStore("null"));
  assert.throws(() => restoreStore('{"profile":{}}'));
});
test("malformed records, invalid profile numbers and invalid dates cannot crash the UI on restore", () => {
  for (const bad of [
    { ...initialStore, entries: [null] },
    { ...initialStore, profile: { ...initialStore.profile, height: 0 } },
    { ...initialStore, weights: [{ date: "2026-02-30", value: 60 }] },
    { ...initialStore, steps: { "2026-12-09": null } },
    { ...initialStore, exercises: [{ id: "a", date: "2026-12-09", name: "วิ่ง", minutes: -1, kcal: 0 }] },
  ]) assert.throws(() => restoreStore(JSON.stringify(bad)));
});
test("date navigation uses local calendar across year boundaries", () => {
  assert.equal(offsetDate("2026-12-31", 1), "2027-01-01");
  assert.equal(offsetDate("2026-01-01", -1), "2025-12-31");
});
test("reset clears the saved health model", () => {
  const store = healthReducer(initialStore, { type: "food/add", entries: [egg] });
  assert.deepEqual(healthReducer(store, { type: "reset" }), initialStore);
});
