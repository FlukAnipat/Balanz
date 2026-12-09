"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import { foods } from "@/lib/health";
import { FoodIcon } from "@/components/icons/domain-icons";

export function FoodForm({ initialMeal, formatKcal, onSave }: {
  initialMeal: string; formatKcal: FormatKcal; onSave: (foodId: number, meal: string, servings: number) => void;
}) {
  const [meal, setMeal] = useState(initialMeal);
  const [servings, setServings] = useState(1);
  const [search, setSearch] = useState("");
  const results = foods.filter(food => food.name.includes(search) || food.category.includes(search));
  return (
    <>
      <div className="form-row">
        <label>มื้ออาหาร<select value={meal} onChange={event => setMeal(event.target.value)}>{MEALS.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>จำนวนเสิร์ฟ<select value={servings} onChange={event => setServings(+event.target.value)}>{[.25, .5, 1, 1.5, 2, 3].map(value => <option value={value} key={value}>{value} เสิร์ฟ</option>)}</select></label>
      </div>
      <label className="search-field"><Search size={19}/><input placeholder="ค้นหาอาหารไทย เช่น ข้าวมันไก่, ไข่ต้ม" value={search} onChange={event => setSearch(event.target.value)}/></label>
      <p className="field-help">เลือกเมนูเพื่อบันทึก · ปรับจำนวนเสิร์ฟก่อนเลือก</p>
      <div className="food-results">
        {results.map(food => <button className="food-result" key={food.id} onClick={() => onSave(food.id, meal, servings)}><FoodIcon name={food.icon}/><span><strong>{food.name}</strong><small>{food.detail}</small></span><b>{formatKcal(food.kcal * servings)}<small> kcal</small></b><Plus size={18}/></button>)}
        {!results.length && <div className="empty-state"><Search/><p>ยังไม่มีเมนูนี้ ลองค้นหาเมนูใกล้เคียง</p></div>}
      </div>
      <p className="field-help">ข้อมูลเริ่มต้น 12 เมนู เป็นค่าประมาณ ยังไม่ผ่านการตรวจสอบ</p>
    </>
  );
}
