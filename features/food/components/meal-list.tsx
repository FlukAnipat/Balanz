import { Plus, Trash2 } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import { foods, type Entry } from "@/lib/health";
import { sumNutrition } from "@/lib/diary";
import { formatNumber } from "@/lib/format";

export function MealList({ entries, formatKcal, onAdd, onRemove }: {
  entries: Entry[]; formatKcal: FormatKcal; onAdd: (meal: string) => void; onRemove: (id: string) => void;
}) {
  return (
    <div className="meal-list">
      {MEALS.map((meal, index) => {
        const list = entries.filter(entry => entry.meal === meal);
        return (
          <section className="meal" key={meal}>
            <header className="meal-header">
              <span className="meal-emoji">{["🌤️", "☀️", "🌙", "🍎"][index]}</span>
              <h3>{meal}</h3>
              <span>{list.length ? `${formatKcal(sumNutrition(list).kcal)} kcal` : "ยังไม่ได้บันทึก"}</span>
              <button className="add-small" aria-label={`เพิ่ม${meal}`} onClick={() => onAdd(meal)}><Plus size={18}/></button>
            </header>
            {list.map(entry => {
              const food = foods.find(food => food.id === entry.foodId);
              if (!food) return null;
              return (
                <div className="logged-food" key={entry.id}>
                  <span className="food-emoji">{food.emoji}</span>
                  <div><strong>{food.name}</strong><small>{entry.servings} เสิร์ฟ · โปรตีน {formatNumber(food.p * entry.servings)} กรัม</small></div>
                  <b>{formatKcal(food.kcal * entry.servings)}<small> kcal</small></b>
                  <button className="icon-button" aria-label={`ลบ ${food.name}`} onClick={() => onRemove(entry.id)}><Trash2 size={16}/></button>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
