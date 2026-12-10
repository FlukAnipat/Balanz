import type { Store } from "./health";
import { isCustomFood } from "./custom-food";

const record = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value));
const finite = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const validDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const id = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const meals = ["มื้อเช้า", "มื้อกลางวัน", "มื้อเย็น", "ของว่าง"];

// Validate before restoring instead of letting malformed browser data crash render.
// On failure the caller preserves the original raw value; do not silently drop records.
export function isValidStore(value: unknown): value is Store {
  if (!record(value) || !record(value.profile)) return false;
  const profile = value.profile;
  if (typeof profile.name !== "string" || !["male", "female"].includes(String(profile.sex)) ||
    !finite(profile.age, 18, 100) || !finite(profile.height, 100, 250) || !finite(profile.weight, 30, 350) ||
    typeof profile.activity !== "number" || ![1.2, 1.375, 1.55, 1.725, 1.9].includes(profile.activity) ||
    !["lose", "lean", "maintain", "gain"].includes(String(profile.goal)) || typeof profile.hideCalories !== "boolean") return false;
  if (typeof value.configured !== "boolean" || !Array.isArray(value.entries) || !Array.isArray(value.weights) || !Array.isArray(value.exercises) ||
    !record(value.water) || !record(value.steps)) return false;
  if (!value.entries.every(entry => record(entry) && id(entry.id) && validDate(entry.date) &&
    meals.includes(String(entry.meal)) && finite(entry.servings, .25, 10) &&
    (entry.customFood !== undefined
      ? entry.foodId === undefined && isCustomFood(entry.customFood)
      : Number.isInteger(entry.foodId) && finite(entry.foodId, 1, Number.MAX_SAFE_INTEGER)))) return false;
  if (!value.weights.every(weight => record(weight) && validDate(weight.date) && finite(weight.value, 30, 350))) return false;
  if (!value.exercises.every(exercise => record(exercise) && id(exercise.id) && validDate(exercise.date) && typeof exercise.name === "string" &&
    finite(exercise.minutes, 1, 480) && finite(exercise.kcal, 0, 100000))) return false;
  if (!Object.entries(value.water).every(([date, amount]) => validDate(date) && finite(amount, 0, Number.MAX_SAFE_INTEGER))) return false;
  if (!Object.entries(value.steps).every(([date, day]) => record(day) && validDate(date) && day.date === date &&
    finite(day.steps, 0, 100000) && Number.isInteger(day.steps) && ["manual", "import"].includes(String(day.source)) &&
    typeof day.updatedAt === "string" && !Number.isNaN(Date.parse(day.updatedAt)))) return false;
  return true;
}
