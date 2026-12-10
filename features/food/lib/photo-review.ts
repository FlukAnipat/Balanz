import { foods, type FoodSelection } from "@/lib/health";
import { parseCustomFood } from "@/lib/custom-food";
import type { PhotoFood } from "@/lib/vision";

export type PhotoDraft = {
  key: string; name: string; kcal: string; servings: string; foodId: number;
  portion: string; confidence: PhotoFood["confidence"]; portionConfidence: PhotoFood["portionConfidence"];
};
export type ConfirmedPhotoFood = FoodSelection & { servings: number };
export function photoDraft(item: PhotoFood, key: string): PhotoDraft {
  const food = foods.find(food => food.id === item.foodId);
  return { ...item, key, kcal: food ? String(food.kcal) : "", servings: String(item.servings) };
}
export function confirmPhotoDraft(draft: PhotoDraft): ConfirmedPhotoFood | null {
  const servings = Number(draft.servings);
  if (!draft.name.trim() || !draft.servings.trim() || !Number.isFinite(servings) || servings < .25 || servings > 5) return null;
  const customFood = parseCustomFood({ name: draft.name, kcal: draft.kcal, p: "", c: "", f: "" });
  if (!customFood) return null;
  const food = foods.find(food => food.id === draft.foodId);
  return food && food.name === customFood.name && food.kcal === customFood.kcal
    ? { foodId: food.id, servings }
    : { customFood, servings };
}
