const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadSource } = require("./helpers/load-source.cjs");
const { monthDays, moveMonth, moveDateByMonth, calendarMarks, calendarMonthTotals } = loadSource("features/progress/lib/calendar");
const { initialStore } = loadSource("lib/health");

test("calendar contains 42 consecutive real dates and starts on Monday", () => {
  const days = monthDays("2026-12", "2026-12-09");
  assert.equal(days.length, 42);
  assert.equal(days[0].date, "2026-11-30");
  assert.equal(new Date(days[0].date + "T12:00:00").getDay(), 1);
  assert.equal(days.filter(day => day.inMonth).length, 31);
  assert.equal(new Set(days.map(day => day.date)).size, 42);
});
test("calendar supports leap February and month/year boundaries", () => {
  assert.equal(monthDays("2024-02", "2024-02-29").filter(day => day.inMonth).length, 29);
  assert.equal(monthDays("2025-02", "2025-02-28").filter(day => day.inMonth).length, 28);
  assert.equal(moveMonth("2026-12", 1), "2027-01");
  assert.equal(moveMonth("2026-01", -1), "2025-12");
});
test("keyboard month movement clamps the day rather than overflowing February", () => {
  assert.equal(moveDateByMonth("2026-01-31", 1), "2026-02-28");
  assert.equal(moveDateByMonth("2024-01-31", 1), "2024-02-29");
  assert.equal(moveDateByMonth("2026-03-31", -1), "2026-02-28");
});
test("today and future dates are marked independently of recorded data", () => {
  const days = monthDays("2026-12", "2026-12-09");
  assert.equal(days.filter(day => day.today).length, 1);
  assert.equal(days.find(day => day.date === "2026-12-09").future, false);
  assert.equal(days.find(day => day.date === "2026-12-10").future, true);
});
test("markers distinguish missing data and recorded zero steps", () => {
  const store = {
    ...initialStore,
    entries: [{ id: "a", date: "2026-12-01", meal: "มื้อเช้า", foodId: 5, servings: 1 }],
    weights: [{ date: "2026-12-02", value: 60 }],
    exercises: [{ id: "e", date: "2026-12-03", name: "เดินเร็ว", minutes: 20, kcal: 80 }],
    steps: { "2026-12-04": { date: "2026-12-04", steps: 0, source: "manual", updatedAt: "2026-12-04T12:00:00Z" } },
  };
  const marks = calendarMarks(store);
  assert.equal(marks["2026-12-01"].foods, 1);
  assert.equal(marks["2026-12-02"].weight, true);
  assert.equal(marks["2026-12-03"].movement, true);
  assert.equal(marks["2026-12-04"].movement, true);
  assert.equal(marks["2026-12-05"], undefined);
  assert.equal(store.entries.length, 1);
});
test("monthly totals count distinct dates and exclude future/out-of-month logs", () => {
  const marks = {
    "2026-12-01": { foods: 3, weight: true, movement: true },
    "2026-12-02": { foods: 1, weight: false, movement: false },
    "2026-12-20": { foods: 1, weight: true, movement: true },
    "2026-11-30": { foods: 1, weight: true, movement: true },
  };
  assert.deepEqual(calendarMonthTotals(marks, "2026-12", "2026-12-09"), { foodDays: 2, weightDays: 1, movementDays: 1 });
});
