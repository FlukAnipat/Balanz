"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import { entryFood, type CustomFood, type Entry } from "@/lib/health";
import { emptyFoodFields, parseCustomFood } from "@/lib/custom-food";
import { CustomFoodFields } from "./custom-food-fields";
import { PhotoEstimateDetails } from "./photo-estimate-details";
import { sumNutrition } from "@/lib/diary";
import { formatNumber } from "@/lib/format";
import { FoodIcon, MealIcon } from "@/components/icons/domain-icons";

type MealListProps = {
  entries: Entry[]; formatKcal: FormatKcal; onAdd: (meal: string) => void; onRemove: (id: string) => void;
  detailed?: boolean; visibleMeals?: string[]; onUpdate?: (id: string, servings: number) => void;
  onUpdateCustom?: (id: string, servings: number, food: CustomFood) => void;
};

export function MealList({ entries, formatKcal, onAdd, onRemove, detailed = false, visibleMeals = MEALS, onUpdate, onUpdateCustom }: MealListProps) {
  return (
    <div className={`meal-list ${detailed ? "detailed-meals" : ""}`}>
      {MEALS.filter(meal => visibleMeals.includes(meal)).map(meal => {
        const list = entries.filter(entry => entry.meal === meal);
        return (
          <section className="meal" key={meal}>
            <header className="meal-header">
              <MealIcon meal={meal}/>
              <h3>{meal}{detailed && <small>{list.length} รายการ</small>}</h3>
              <span>{list.length ? `${formatKcal(sumNutrition(list).kcal)} kcal` : "ยังไม่ได้บันทึก"}</span>
              <button className="add-small" aria-label={`เพิ่ม${meal}`} onClick={() => onAdd(meal)}><Plus size={18}/></button>
            </header>
            {list.map(entry => <MealEntry key={entry.id} entry={entry} formatKcal={formatKcal} detailed={detailed} onRemove={onRemove} onUpdate={onUpdate} onUpdateCustom={onUpdateCustom}/>)}
            {detailed && !list.length && <p className="empty-meal-note">ยังไม่มีรายการในมื้อนี้ กด + เพื่อเพิ่มอาหาร</p>}
          </section>
        );
      })}
    </div>
  );
}

function MealEntry({ entry, formatKcal, detailed, onRemove, onUpdate, onUpdateCustom }: {
  entry: Entry; formatKcal: FormatKcal; detailed: boolean;
  onRemove: (id: string) => void; onUpdate?: (id: string, servings: number) => void;
  onUpdateCustom?: (id: string, servings: number, food: CustomFood) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [servings, setServings] = useState(String(entry.servings));
  const [fields, setFields] = useState(emptyFoodFields);
  const [error, setError] = useState("");
  const food = entryFood(entry);
  if (!food) return null;
  const nutrient = (value: number | null) => value === null ? "ไม่ทราบ" : `${formatNumber(value * entry.servings)} g`;
  return (
    <div className={detailed ? "diary-entry" : undefined}>
      <div className="logged-food">
        <FoodIcon name={food.icon}/>
        <div>
          <strong>{food.name}</strong>
          <small>{entry.servings} เสิร์ฟ{detailed ? ` · ต่อเสิร์ฟ: ${food.detail}` : ` · โปรตีน ${nutrient(food.p)}`}</small>
          {detailed && <div className="entry-nutrients"><span>โปรตีน {nutrient(food.p)}</span><span>คาร์บ {nutrient(food.c)}</span><span>ไขมัน {nutrient(food.f)}</span></div>}
        </div>
        <b>{formatKcal(food.kcal * entry.servings)}<small> kcal</small></b>
        {detailed && onUpdate && <button className="icon-button" aria-label={`แก้ไขปริมาณ ${food.name}`} aria-expanded={editing} onClick={() => {
          setServings(String(entry.servings)); setError("");
          setFields({ name: food.name, kcal: String(food.kcal), p: food.p === null ? "" : String(food.p), c: food.c === null ? "" : String(food.c), f: food.f === null ? "" : String(food.f) });
          setEditing(!editing);
        }}><Pencil size={15}/></button>}
        <button className="icon-button" aria-label={`ลบ ${food.name}`} onClick={() => onRemove(entry.id)}><Trash2 size={16}/></button>
      </div>
      {detailed && entry.customFood?.photoEstimate && <PhotoEstimateDetails estimate={entry.customFood.photoEstimate} servings={entry.servings} formatKcal={formatKcal}/>}
      {editing && onUpdate && <form className={`entry-editor ${entry.customFood ? "custom-entry-editor" : ""}`} onSubmit={event => {
        event.preventDefault();
        const value = Number(servings);
        if (!servings.trim() || !Number.isFinite(value) || value < .25 || value > 10) { setError("จำนวนเสิร์ฟต้องอยู่ระหว่าง 0.25–10"); return; }
        if (entry.customFood && onUpdateCustom) {
          const custom = parseCustomFood(fields);
          if (!custom) { setError("ตรวจสอบแคลอรีและสารอาหารอีกครั้ง"); return; }
          if (entry.customFood.photoEstimate && custom.name === entry.customFood.name && custom.kcal === entry.customFood.kcal) {
            custom.photoEstimate = entry.customFood.photoEstimate;
          }
          onUpdateCustom(entry.id, value, custom);
        } else onUpdate(entry.id, value);
        setEditing(false);
      }}>
        {entry.customFood && onUpdateCustom ? <CustomFoodFields value={fields} onChange={setFields}
          perServing={Number(servings) !== 1} expanded={entry.servings !== 1 || [food.p, food.c, food.f].some(value => value !== null)}>
          <label>จำนวนเสิร์ฟ<input aria-label={`จำนวนเสิร์ฟ ${food.name}`} type="number" min=".25" max="10" step="any" required value={servings} onChange={event => setServings(event.target.value)}/></label>
        </CustomFoodFields> :
          <label>จำนวนเสิร์ฟ<input aria-label={`จำนวนเสิร์ฟ ${food.name}`} type="number" min=".25" max="10" step="any" required value={servings} onChange={event => setServings(event.target.value)}/></label>}
        <span>≈ {formatKcal((entry.customFood ? parseCustomFood(fields)?.kcal ?? 0 : food.kcal) * (Number(servings) || 0))} kcal</span>
        {error && <p role="alert">{error}</p>}
        <button className="button primary" type="submit"><Check size={15}/>บันทึก</button>
        <button className="icon-button" type="button" aria-label="ยกเลิกแก้ไขปริมาณ" onClick={() => setEditing(false)}><X size={17}/></button>
      </form>}
    </div>
  );
}
