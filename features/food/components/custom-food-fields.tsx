"use client";

import type { CustomFoodFields as Fields } from "@/lib/custom-food";
import type { ReactNode } from "react";

export function CustomFoodFields({ value, onChange, children, expanded = false, perServing = false }: {
  value: Fields; onChange: (fields: Fields) => void; children?: ReactNode; expanded?: boolean; perServing?: boolean;
}) {
  function field(key: keyof Fields, text: string) { onChange({ ...value, [key]: text }); }
  return <div className="custom-food-fields">
    <label>ชื่ออาหาร (ไม่บังคับ)<input maxLength={120} placeholder="เช่น แซนด์วิชทูน่า" value={value.name} onChange={e => field("name", e.target.value)}/></label>
    <label>{perServing ? "แคลอรีต่อ 1 เสิร์ฟ (kcal)" : "แคลอรี (kcal)"}<input type="number" inputMode="decimal" min="0" max="10000" step="any" required placeholder="เช่น 350" value={value.kcal} onChange={e => field("kcal", e.target.value)}/></label>
    <details className="food-extra-details" open={expanded || undefined} onInvalidCapture={event => { event.currentTarget.open = true; }}>
      <summary>รายละเอียดเพิ่มเติม</summary>
      <div className="food-extra-content">
      {children}
      <div className="custom-macros">
      {([["p", "โปรตีน"], ["c", "คาร์บ"], ["f", "ไขมัน"]] as const).map(([key, label]) =>
        <label key={key}>{label} (g)<input type="number" inputMode="decimal" min="0" max="1000" step="any" placeholder="ไม่ทราบ" value={value[key]} onChange={e => field(key, e.target.value)}/></label>)}
      </div>
      <p className="field-help">ค่าต่อ 1 เสิร์ฟ · ไม่ทราบสารอาหารให้เว้นว่าง</p>
      </div>
    </details>
  </div>;
}
