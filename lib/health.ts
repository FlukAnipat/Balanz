export type FoodIconName = "meal" | "poultry" | "salad" | "soup" | "egg" | "grain" | "fruit" | "dairy" | "oats" | "coffee";
export type ActivityIconName = "walk" | "run" | "cycle" | "strength" | "mobility" | "swim" | "activity";
export type Food = { id: number; name: string; detail: string; icon: FoodIconName; kcal: number; p: number; c: number; f: number; category: string };
// Starter estimates per serving, not a clinically verified food database.
export const foods: Food[] = [
  { id: 1, name: "ข้าวกะเพราไก่ ไข่ดาว", detail: "1 จาน · ประมาณ 350 กรัม", icon: "meal", kcal: 580, p: 28, c: 65, f: 23, category: "อาหารจานเดียว" },
  { id: 2, name: "ข้าวมันไก่", detail: "1 จาน · ประมาณ 300 กรัม", icon: "poultry", kcal: 596, p: 25, c: 70, f: 24, category: "อาหารจานเดียว" },
  { id: 3, name: "ส้มตำไทย", detail: "1 จาน · ประมาณ 200 กรัม", icon: "salad", kcal: 120, p: 3, c: 22, f: 3, category: "อาหารไทย" },
  { id: 4, name: "ก๋วยเตี๋ยวน้ำใสไก่", detail: "1 ชาม · ประมาณ 350 กรัม", icon: "soup", kcal: 320, p: 22, c: 45, f: 6, category: "อาหารไทย" },
  { id: 5, name: "ไข่ต้ม", detail: "1 ฟอง · ประมาณ 50 กรัม", icon: "egg", kcal: 75, p: 6, c: 1, f: 5, category: "โปรตีน" },
  { id: 6, name: "อกไก่ย่าง", detail: "1 ชิ้น · ประมาณ 100 กรัม", icon: "poultry", kcal: 165, p: 31, c: 0, f: 4, category: "โปรตีน" },
  { id: 7, name: "ข้าวกล้อง", detail: "1 ทัพพี · ประมาณ 80 กรัม", icon: "grain", kcal: 110, p: 3, c: 23, f: 1, category: "ข้าวและแป้ง" },
  { id: 8, name: "กล้วยหอม", detail: "1 ลูก · ประมาณ 120 กรัม", icon: "fruit", kcal: 105, p: 1, c: 27, f: 0, category: "ผลไม้" },
  { id: 9, name: "โยเกิร์ตรสธรรมชาติ", detail: "1 ถ้วย · ประมาณ 135 กรัม", icon: "dairy", kcal: 100, p: 6, c: 12, f: 3, category: "นมและโยเกิร์ต" },
  { id: 10, name: "สลัดผักอกไก่", detail: "1 ชาม · ประมาณ 250 กรัม", icon: "salad", kcal: 280, p: 30, c: 18, f: 10, category: "โปรตีน" },
  { id: 11, name: "ข้าวโอ๊ตกับผลไม้", detail: "1 ชาม · ประมาณ 200 กรัม", icon: "oats", kcal: 310, p: 12, c: 48, f: 8, category: "ข้าวและแป้ง" },
  { id: 12, name: "ลาเต้ไม่หวาน", detail: "1 แก้ว · ประมาณ 250 มล.", icon: "coffee", kcal: 120, p: 7, c: 10, f: 6, category: "เครื่องดื่ม" },
];
export type Profile = { name: string; sex: "male" | "female"; age: number; height: number; weight: number; activity: number; goal: "lose" | "lean" | "maintain" | "gain"; hideCalories: boolean };
export const defaultProfile: Profile = { name: "คุณ", sex: "female", age: 28, height: 165, weight: 60, activity: 1.55, goal: "maintain", hideCalories: false };
export function calculate(p: Profile) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const tdee = Math.round(bmr * p.activity);
  const floor = Math.max(bmr, p.sex === "male" ? 1500 : 1200);
  const underweight = p.weight / (p.height / 100) ** 2 < 18.5;
  const deficit = underweight ? 0 : p.goal === "lose" ? -300 : p.goal === "lean" ? -200 : 0;
  const kcal = Math.round(Math.max(floor, tdee + (p.goal === "gain" ? 250 : deficit)));
  const protein = Math.round(p.weight * (p.goal === "lean" ? 2 : 1.8));
  const fat = Math.round(kcal * .28 / 9);
  return { bmr: Math.round(bmr), tdee, kcal, protein, fat, carbs: Math.round((kcal - protein * 4 - fat * 9) / 4), water: Math.round(p.weight * 35 / 250) * 250, bmi: +(p.weight / (p.height / 100) ** 2).toFixed(1) };
}
export function localDate(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
export type CustomFood = { name: string; kcal: number; p: number | null; c: number | null; f: number | null; photoEstimate?: import("./photo-nutrition").PhotoNutrition };
export type FoodSelection = { foodId: number; customFood?: never } | { foodId?: never; customFood: CustomFood };
export type Entry = { id: string; date: string; meal: string; servings: number } & FoodSelection;
export function entryFood(entry: FoodSelection) {
  return entry.customFood
    ? { ...entry.customFood, icon: "meal" as const, detail: entry.customFood.photoEstimate ? "ค่าประมาณจากภาพ" : "ข้อมูลที่กรอกเอง", category: "อาหารของฉัน" }
    : foods.find(food => food.id === entry.foodId);
}
export type Exercise = { id: string; date: string; name: string; minutes: number; kcal: number };
export type Weight = { date: string; value: number };
export type StepDay = { date: string; steps: number; source: "manual" | "import"; updatedAt: string };
export type Store = { profile: Profile; configured: boolean; entries: Entry[]; water: Record<string, number>; exercises: Exercise[]; weights: Weight[]; steps: Record<string, StepDay> };
export const initialStore: Store = { profile: defaultProfile, configured: false, entries: [], water: {}, exercises: [], weights: [], steps: {} };
export const activities: { name: string; met: number; icon: ActivityIconName }[] = [
  { name: "เดินเร็ว", met: 4.3, icon: "walk" },
  { name: "วิ่ง", met: 8, icon: "run" },
  { name: "ปั่นจักรยาน", met: 6.8, icon: "cycle" },
  { name: "เวทเทรนนิ่ง", met: 3.5, icon: "strength" },
  { name: "โยคะ", met: 2.5, icon: "mobility" },
  { name: "ว่ายน้ำ", met: 6, icon: "swim" },
];
