const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./helpers/load-ts.cjs");
const { calculate, defaultProfile, foods, localDate } = loadTs("health");

test("Mifflin–St Jeor female BMR and TDEE", () => {
  const result = calculate(defaultProfile);
  assert.equal(result.bmr, 1330);
  assert.equal(result.tdee, 2062);
  assert.equal(result.kcal, result.tdee);
});
test("Mifflin–St Jeor male BMR", () => {
  assert.equal(calculate({ ...defaultProfile, sex: "male" }).bmr, 1496);
});
test("moderate calorie adjustment for goals", () => {
  const base = calculate(defaultProfile);
  assert.equal(calculate({ ...defaultProfile, goal: "lose" }).kcal, base.tdee - 300);
  assert.equal(calculate({ ...defaultProfile, goal: "gain" }).kcal, base.tdee + 250);
});
test("calorie guardrails enforce sex-specific minimum and BMR", () => {
  for (const sex of ["male", "female"]) {
    const result = calculate({ ...defaultProfile, sex, weight: 40, height: 150, age: 70, activity: 1.2, goal: "lose" });
    assert.ok(result.kcal >= (sex === "male" ? 1500 : 1200));
    assert.ok(result.kcal >= result.bmr);
  }
});
test("macros approximately add up to calorie target", () => {
  const result = calculate(defaultProfile);
  assert.ok(Math.abs(result.protein * 4 + result.carbs * 4 + result.fat * 9 - result.kcal) <= 4);
  assert.equal(result.protein, 108);
  assert.ok(result.carbs > 0);
});
test("foods have unique IDs and nonnegative nutrition", () => {
  assert.equal(new Set(foods.map(f => f.id)).size, foods.length);
  for (const food of foods) for (const key of ["kcal", "p", "c", "f"]) assert.ok(food[key] >= 0);
});
test("localDate uses local calendar rather than UTC", () => {
  assert.equal(localDate(new Date(2026, 11, 9, 23, 59)), "2026-12-09");
});

test("lean goal uses a smaller deficit and higher protein", () => {
  const result = calculate({ ...defaultProfile, goal: "lean" });
  assert.equal(result.kcal, result.tdee - 200);
  assert.equal(result.protein, 120);
});
test("underweight profile is not given a weight-loss deficit", () => {
  const result = calculate({ ...defaultProfile, weight: 40, height: 170, goal: "lose" });
  assert.ok(result.kcal >= result.tdee);
});
