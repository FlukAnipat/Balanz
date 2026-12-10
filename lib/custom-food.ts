import type { CustomFood } from "./health";
import { isPhotoNutrition } from "./photo-nutrition";

export type CustomFoodFields = { name: string; kcal: string; p: string; c: string; f: string };
export const emptyFoodFields: CustomFoodFields = { name: "", kcal: "", p: "", c: "", f: "" };
export function isCustomFood(value: unknown): value is CustomFood {
  if (!value || typeof value !== "object") return false;
  const food = value as Record<string, unknown>;
  const number = (n: unknown, max: number) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max;
  return typeof food.name === "string" && food.name.trim().length > 0 && food.name.length <= 120 &&
    number(food.kcal, 10000) && [food.p, food.c, food.f].every(n => n === null || number(n, 1000)) &&
    (food.photoEstimate === undefined || (isPhotoNutrition(food.photoEstimate) && food.photoEstimate.kcal === food.kcal));
}
export function parseCustomFood(fields: CustomFoodFields): CustomFood | null {
  if (!fields.kcal.trim()) return null;
  const food = {
    name: fields.name.trim() || "บันทึกแคลอรี",
    kcal: Number(fields.kcal),
    p: fields.p.trim() ? Number(fields.p) : null,
    c: fields.c.trim() ? Number(fields.c) : null,
    f: fields.f.trim() ? Number(fields.f) : null,
  };
  return isCustomFood(food) ? food : null;
}
