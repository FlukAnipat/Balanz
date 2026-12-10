import { foods } from "./health";
import { parsePhotoNutrition, type PhotoNutrition } from "./photo-nutrition";

export type FoodSuggestion = { name: string; foodId: number; servings: number; confidence: "low" | "medium" | "high" };
export type PhotoFood = FoodSuggestion & { portion: string; portionConfidence: "low" | "medium" | "high"; nutrition: PhotoNutrition };
export type FoodAnalysis = { scene: string; coverage: "complete" | "partial" | "uncertain"; warnings: string[]; items: PhotoFood[] };

// Require a whole-image inventory; an old catalog-only response must not look complete.
export function parseFoodAnalysis(value: unknown, normalizeRange = false): FoodAnalysis {
  const data = value as Record<string, unknown> | null;
  const text = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;
  if (!data || !text(data.scene, 500) || !["complete", "partial", "uncertain"].includes(String(data.coverage)) ||
    !Array.isArray(data.warnings) || data.warnings.length > 10 || !data.warnings.every(v => text(v, 300))) {
    throw new Error("ผลวิเคราะห์ยังตรวจอาหารทั้งจานไม่ได้ กรุณาลองใหม่หรือกรอกเอง");
  }
  const suggestions = parseSuggestions(value);
  const items = suggestions.map((item, i) => {
    const raw = (data.items as Record<string, unknown>[])[i];
    if (!text(raw.portion, 200) || !["low", "medium", "high"].includes(String(raw.portionConfidence))) {
      throw new Error("ผลวิเคราะห์ไม่ระบุความไม่แน่นอนของปริมาณ");
    }
    // A different dish cannot borrow an unrelated catalog food's calories.
    const food = foods.find(food => food.id === item.foodId);
    const matched = food?.name === item.name;
    return { ...item, foodId: matched ? item.foodId : 0, servings: 1, nutrition: parsePhotoNutrition(raw.nutrition, normalizeRange),
      portion: raw.portion.trim(), portionConfidence: raw.portionConfidence as PhotoFood["portionConfidence"] };
  });
  return { scene: data.scene.trim(), coverage: data.coverage as FoodAnalysis["coverage"], warnings: data.warnings.map(v => (v as string).trim()), items };
}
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
