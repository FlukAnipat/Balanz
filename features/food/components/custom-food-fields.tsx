"use client";

import type { CustomFoodFields as Fields } from "@/lib/custom-food";

export function CustomFoodFields({ value, onChange }: { value: Fields; onChange: (fields: Fields) => void }) {
  function field(key: keyof Fields, text: string) { onChange({ ...value, [key]: text }); }
  return <div className="custom-food-fields">
    <label>ชื่ออาหาร (ไม่บังคับ)<input maxLength={120} placeholder="เช่น แซนด์วิชทูน่า" value={value.name} onChange={e => field("name", e.target.value)}/></label>
    <label>แคลอรีต่อ 1 เสิร์ฟ (kcal)<input type="number" inputMode="decimal" min="0" max="10000" step="any" required placeholder="ดูจากฉลากหรือค่าประมาณของคุณ" value={value.kcal} onChange={e => field("kcal", e.target.value)}/></label>
    <p className="field-help">กรอกแคลอรีตามปริมาณที่กินแล้ว ให้ใช้ 1 เสิร์ฟด้านล่าง ไม่ทราบสารอาหารให้เว้นว่าง ไม่ต้องใส่ 0</p>
    <div className="custom-macros">
      {([["p", "โปรตีน"], ["c", "คาร์บ"], ["f", "ไขมัน"]] as const).map(([key, label]) =>
        <label key={key}>{label} (g)<input type="number" inputMode="decimal" min="0" max="1000" step="any" placeholder="ไม่ทราบ" value={value[key]} onChange={e => field(key, e.target.value)}/></label>)}
    </div>
  </div>;
}
