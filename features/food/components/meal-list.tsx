"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import { foods, type Entry } from "@/lib/health";
import { sumNutrition } from "@/lib/diary";
import { formatNumber } from "@/lib/format";
import { FoodIcon, MealIcon } from "@/components/icons/domain-icons";

type MealListProps = {
  entries: Entry[]; formatKcal: FormatKcal; onAdd: (meal: string) => void; onRemove: (id: string) => void;
  detailed?: boolean; visibleMeals?: string[]; onUpdate?: (id: string, servings: number) => void;
};

export function MealList({ entries, formatKcal, onAdd, onRemove, detailed = false, visibleMeals = MEALS, onUpdate }: MealListProps) {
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
            {list.map(entry => <MealEntry key={entry.id} entry={entry} formatKcal={formatKcal} detailed={detailed} onRemove={onRemove} onUpdate={onUpdate}/>)}
            {detailed && !list.length && <p className="empty-meal-note">ยังไม่มีรายการในมื้อนี้ กด + เพื่อเพิ่มอาหาร</p>}
          </section>
        );
      })}
    </div>
  );
}

function MealEntry({ entry, formatKcal, detailed, onRemove, onUpdate }: {
  entry: Entry; formatKcal: FormatKcal; detailed: boolean;
  onRemove: (id: string) => void; onUpdate?: (id: string, servings: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [servings, setServings] = useState(String(entry.servings));
  const food = foods.find(food => food.id === entry.foodId);
  if (!food) return null;
  return (
    <div className={detailed ? "diary-entry" : undefined}>
      <div className="logged-food">
        <FoodIcon name={food.icon}/>
        <div>
          <strong>{food.name}</strong>
          <small>{entry.servings} เสิร์ฟ{detailed ? ` · ต่อเสิร์ฟ: ${food.detail}` : ` · โปรตีน ${formatNumber(food.p * entry.servings)} กรัม`}</small>
          {detailed && <div className="entry-nutrients"><span>โปรตีน {formatNumber(food.p * entry.servings)} g</span><span>คาร์บ {formatNumber(food.c * entry.servings)} g</span><span>ไขมัน {formatNumber(food.f * entry.servings)} g</span></div>}
        </div>
        <b>{formatKcal(food.kcal * entry.servings)}<small> kcal</small></b>
        {detailed && onUpdate && <button className="icon-button" aria-label={`แก้ไขปริมาณ ${food.name}`} aria-expanded={editing} onClick={() => { setServings(String(entry.servings)); setEditing(!editing); }}><Pencil size={15}/></button>}
        <button className="icon-button" aria-label={`ลบ ${food.name}`} onClick={() => onRemove(entry.id)}><Trash2 size={16}/></button>
      </div>
      {editing && onUpdate && <form className="entry-editor" onSubmit={event => {
        event.preventDefault();
        const value = Number(servings);
        if (Number.isFinite(value) && value >= .25 && value <= 10) { onUpdate(entry.id, value); setEditing(false); }
      }}>
        <label>จำนวนเสิร์ฟ<input aria-label={`จำนวนเสิร์ฟ ${food.name}`} type="number" min=".25" max="10" step=".25" required value={servings} onChange={event => setServings(event.target.value)}/></label>
        <span>≈ {formatKcal(food.kcal * (Number(servings) || 0))} kcal</span>
        <button className="button primary" type="submit"><Check size={15}/>บันทึก</button>
        <button className="icon-button" type="button" aria-label="ยกเลิกแก้ไขปริมาณ" onClick={() => setEditing(false)}><X size={17}/></button>
      </form>}
    </div>
  );
}
