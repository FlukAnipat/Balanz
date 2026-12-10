import { calculate, entryFood, type Entry, type Store, type Weight } from "./health";
import { offsetDate } from "./format";

export function sumNutrition(entries: Entry[]) {
  return entries.reduce((total, entry) => {
    const food = entryFood(entry);
    if (!food) return total;
    return {
      kcal: total.kcal + food.kcal * entry.servings,
      p: total.p + (food.p ?? 0) * entry.servings,
      c: total.c + (food.c ?? 0) * entry.servings,
      f: total.f + (food.f ?? 0) * entry.servings,
    };
  }, { kcal: 0, p: 0, c: 0, f: 0 });
}

export function getDaySummary(store: Store, date: string) {
  const entries = store.entries.filter(entry => entry.date === date);
  const exercises = store.exercises.filter(entry => entry.date === date);
  return {
    target: calculate(store.profile),
    entries,
    totals: sumNutrition(entries),
    incompleteNutrition: entries.some(entry => {
      const food = entryFood(entry);
      return !food || [food.p, food.c, food.f].some(value => value === null);
    }),
    water: store.water[date] || 0,
    stepDay: store.steps[date],
    exercises,
    burned: exercises.reduce((sum, entry) => sum + entry.kcal, 0),
    weights: store.weights.filter(entry => entry.date <= date).sort((a, b) => a.date.localeCompare(b.date)),
  };
}
export type DaySummary = ReturnType<typeof getDaySummary>;

export function getWeekSummary(entries: Entry[], date: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = offsetDate(date, index - 6);
    const items = entries.filter(entry => entry.date === day);
    return { date: day, logged: items.length > 0, kcal: sumNutrition(items).kcal };
  });
}

export function getWeightSeries(weights: Weight[]) {
  const recent = [...weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  if (recent.length < 2) return [];
  const min = Math.min(...recent.map(weight => weight.value)) - .5;
  const max = Math.max(...recent.map(weight => weight.value)) + .5;
  let ewma = recent[0].value;
  return recent.map((weight, index) => {
    ewma = index ? weight.value * .4 + ewma * .6 : weight.value;
    return {
      ...weight,
      trend: ewma,
      x: 35 + index * 630 / (recent.length - 1),
      y: 165 - (ewma - min) / (max - min) * 130,
    };
  });
}
