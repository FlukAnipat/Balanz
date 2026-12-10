// Reference values per 100 g, USDA FoodData Central SR Legacy.
// These are fixed ingredient references, not a live database lookup or a measured meal.
export const photoReferences = {
  "rice-cooked": { name: "ข้าวขาวสุก", kcal: 130, url: "https://fdc.nal.usda.gov/food-details/168878/nutrients" },
  "egg-boiled": { name: "ไข่ต้มทั้งฟอง", kcal: 155, url: "https://fdc.nal.usda.gov/food-details/173424/nutrients" },
  "olive-oil": { name: "น้ำมันมะกอก", kcal: 884, url: "https://fdc.nal.usda.gov/food-details/171413/nutrients" },
} as const;
export type PhotoReferenceId = keyof typeof photoReferences | "estimate";
export type NutritionComponent = { name: string; grams: number; kcalPer100g: number; referenceId: PhotoReferenceId };
export type PhotoNutrition = { kcal: number; low: number; high: number; basis: string; components: NutritionComponent[] };
const number = (v: unknown, max: number) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
export function parsePhotoNutrition(value: unknown, normalizeRange = false): PhotoNutrition {
  if (!value || typeof value !== "object") throw new Error("ไม่พบค่าประมาณแคลอรีจากภาพ");
  const v = value as Record<string, unknown>;
  if (typeof v.basis !== "string" || !v.basis.trim() || v.basis.length > 600 ||
    !number(v.low, 10000) || !number(v.high, 10000) || !Array.isArray(v.components) || !v.components.length || v.components.length > 15) {
    throw new Error("รูปแบบค่าประมาณแคลอรีไม่ถูกต้อง");
  }
  const components = v.components.map((raw: unknown): NutritionComponent => {
    if (!raw || typeof raw !== "object") throw new Error("ส่วนประกอบอาหารไม่ถูกต้อง");
    const c = raw as Record<string, unknown>;
    if (typeof c.name !== "string" || !c.name.trim() || c.name.length > 100 ||
      !number(c.grams, 3000) || !number(c.kcalPer100g, 950) || typeof c.referenceId !== "string" ||
      (c.referenceId !== "estimate" && !Object.hasOwn(photoReferences, c.referenceId))) throw new Error("ค่าอ้างอิงส่วนประกอบอาหารไม่ถูกต้อง");
    const referenceId = c.referenceId as PhotoReferenceId;
    return { name: c.name.trim(), grams: c.grams as number, referenceId,
      kcalPer100g: referenceId === "estimate" ? c.kcalPer100g as number : photoReferences[referenceId].kcal };
  });
  const kcal = Math.round(components.reduce((sum, c) => sum + c.grams * c.kcalPer100g / 100, 0));
  const low = v.low as number, high = v.high as number;
  if (!number(kcal, 10000) || low > high || (!normalizeRange && (low > kcal || high < kcal))) throw new Error("ช่วงแคลอรีไม่สอดคล้องกับส่วนประกอบอาหาร");
  const widened = low > kcal || high < kcal;
  return { kcal, low: Math.min(low, kcal), high: Math.max(high, kcal),
    basis: widened ? `${v.basis.trim().slice(0, 500)} · ระบบขยายช่วงให้ครอบคลุมผลคำนวณจากส่วนประกอบ ไม่ใช่การวัดจริง` : v.basis.trim(), components };
}
export function isPhotoNutrition(value: unknown): value is PhotoNutrition {
  try {
    const parsed = parsePhotoNutrition(value);
    const original = value as PhotoNutrition;
    return original.kcal === parsed.kcal && original.components.every((c, i) =>
      c.kcalPer100g === parsed.components[i].kcalPer100g && c.name === parsed.components[i].name);
  } catch { return false; }
}
