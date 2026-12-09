import type { FormatKcal } from "@/features/balanz/types";
import type { Entry } from "@/lib/health";
import { MealList } from "./components/meal-list";

export function FoodView({ entries, formatKcal, onAdd, onRemove }: {
  entries: Entry[]; formatKcal: FormatKcal; onAdd: (meal: string) => void; onRemove: (id: string) => void;
}) {
  return <article className="card food-page"><div className="card-heading"><h2>บันทึกมื้ออาหาร</h2><span className="muted">{entries.length} รายการ</span></div><MealList entries={entries} formatKcal={formatKcal} onAdd={onAdd} onRemove={onRemove}/><p className="card-footnote">ฐานเริ่มต้น 12 เมนู ยังไม่ใช่ข้อมูลโภชนาการที่ผ่านการตรวจสอบ</p></article>;
}
