import { foods } from "./health";

export type FoodSuggestion = { name: string; foodId: number; servings: number; confidence: "low" | "medium" | "high" };
export function parseSuggestions(value: unknown): FoodSuggestion[] {
  if (!value || typeof value !== "object" || !("items" in value) || !Array.isArray(value.items) || value.items.length < 1 || value.items.length > 10) {
    throw new Error("ไม่พบอาหารที่วิเคราะห์ได้ ลองถ่ายใหม่หรือค้นหาด้วยชื่อ");
  }
  return value.items.map((item: unknown) => {
    if (!item || typeof item !== "object") throw new Error("รูปแบบผลวิเคราะห์ไม่ถูกต้อง");
    const v = item as Record<string, unknown>;
    if (typeof v.name !== "string" || !v.name.trim() || v.name.length > 100 ||
      typeof v.foodId !== "number" || (v.foodId !== 0 && !foods.some(f => f.id === v.foodId)) ||
      typeof v.servings !== "number" || !Number.isFinite(v.servings) || v.servings < .25 || v.servings > 5 ||
      !["low", "medium", "high"].includes(String(v.confidence))) throw new Error("รูปแบบผลวิเคราะห์ไม่ถูกต้อง กรุณาลองอีกครั้ง");
    return { name: v.name.trim(), foodId: v.foodId, servings: v.servings, confidence: v.confidence as FoodSuggestion["confidence"] };
  });
}
