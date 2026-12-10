"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import { foods, type FoodSelection } from "@/lib/health";
import { emptyFoodFields, parseCustomFood } from "@/lib/custom-food";
import { CustomFoodFields } from "./custom-food-fields";
import { FoodIcon } from "@/components/icons/domain-icons";

export function FoodForm({ initialMeal, formatKcal, onSave }: {
  initialMeal: string; formatKcal: FormatKcal; onSave: (food: FoodSelection, meal: string, servings: number) => void;
}) {
  const [meal, setMeal] = useState(initialMeal);
  const [servings, setServings] = useState(1);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"manual" | "catalog">("manual");
  const [fields, setFields] = useState(emptyFoodFields);
  const [error, setError] = useState("");
  const results = foods.filter(food => food.name.includes(search) || food.category.includes(search));
  return (
    <>
      <div className="meal-filters" role="group" aria-label="วิธีบันทึกอาหาร">
        <button aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>กรอกเอง / ใส่แคลอรี</button>
        <button aria-pressed={mode === "catalog"} onClick={() => setMode("catalog")}>ค้นหาเมนูตัวอย่าง</button>
      </div>
      {mode === "manual" ? <form className="manual-food-form" onSubmit={event => {
        event.preventDefault();
        const food = parseCustomFood(fields);
        if (!food || !Number.isFinite(servings) || servings < .25 || servings > 10) { setError("ตรวจสอบแคลอรี สารอาหาร และจำนวนเสิร์ฟอีกครั้ง"); return; }
        onSave({ customFood: food }, meal, servings);
      }}>
        <CustomFoodFields value={fields} onChange={setFields}/>
        <div className="form-row">
          <label>มื้ออาหาร<select value={meal} onChange={e => setMeal(e.target.value)}>{MEALS.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>จำนวนเสิร์ฟ<input type="number" min=".25" max="10" step="any" required value={servings || ""} onChange={e => setServings(Number(e.target.value))}/></label>
        </div>
        <p className="field-help">รวม {formatKcal((parseCustomFood(fields)?.kcal ?? 0) * servings)} kcal · บันทึกแค่แคลอรีได้โดยไม่ต้องใส่ชื่อ</p>
        {error && <p role="alert">{error}</p>}
        <button className="button primary" type="submit"><Plus size={18}/>บันทึกอาหาร</button>
      </form> : <>
      <div className="form-row">
        <label>มื้ออาหาร<select value={meal} onChange={event => setMeal(event.target.value)}>{MEALS.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>จำนวนเสิร์ฟ<select value={servings} onChange={event => setServings(+event.target.value)}>{[.25, .5, 1, 1.5, 2, 3].map(value => <option value={value} key={value}>{value} เสิร์ฟ</option>)}</select></label>
      </div>
      <label className="search-field"><Search size={19}/><input placeholder="ค้นหาอาหารไทย เช่น ข้าวมันไก่, ไข่ต้ม" value={search} onChange={event => setSearch(event.target.value)}/></label>
      <p className="field-help">เลือกเมนูเพื่อบันทึก · ปรับจำนวนเสิร์ฟก่อนเลือก</p>
      <div className="food-results">
        {results.map(food => <button className="food-result" key={food.id} onClick={() => onSave({ foodId: food.id }, meal, servings)}><FoodIcon name={food.icon}/><span><strong>{food.name}</strong><small>{food.detail}</small></span><b>{formatKcal(food.kcal * servings)}<small> kcal</small></b><Plus size={18}/></button>)}
        {!results.length && <div className="empty-state"><Search/><p>ยังไม่มีเมนูนี้ กรอกชื่อและแคลอรีเองได้</p><button className="button secondary" onClick={() => { setFields({ ...emptyFoodFields, name: search.slice(0, 120) }); setMode("manual"); }}>กรอกอาหารนี้เอง</button></div>}
      </div>
      <p className="field-help">ข้อมูลเริ่มต้น 12 เมนู เป็นค่าประมาณ ยังไม่ผ่านการตรวจสอบ</p>
      </>}
    </>
  );
}
