"use client";

import { useState } from "react";
import { Camera, Clock3, Plus, Search, ShieldCheck, SlidersHorizontal, Utensils, X } from "lucide-react";
import { MEALS } from "@/features/balanz/constants";
import type { FormatKcal } from "@/features/balanz/types";
import type { DaySummary } from "@/lib/diary";
import type { CustomFood, Entry, FoodSelection } from "@/lib/health";
import { JournalSummary } from "./components/journal-summary";
import { MealList } from "./components/meal-list";
import { filterJournal, recentJournalFoods } from "./lib/journal";
import { FoodIcon } from "@/components/icons/domain-icons";

export function FoodView({ summary, allEntries, date, configured, formatKcal, onAdd, onRemove, onCamera, onGoal, onUpdate, onQuickAdd, onUpdateCustom }: {
  summary: DaySummary; allEntries: Entry[]; date: string; configured: boolean; formatKcal: FormatKcal;
  onAdd: (meal: string) => void; onRemove: (id: string) => void; onCamera: () => void; onGoal: () => void;
  onUpdate: (id: string, servings: number) => void; onQuickAdd: (food: FoodSelection, meal: string) => void;
  onUpdateCustom?: (id: string, servings: number, food: CustomFood) => void;
}) {
  const [query, setQuery] = useState("");
  const [meal, setMeal] = useState("all");
  const [quickMeal, setQuickMeal] = useState(MEALS[0]);
  const filtered = filterJournal(summary.entries, query, meal);
  const recent = recentJournalFoods(allEntries, date);
  const isFiltered = query.trim().length > 0 || meal !== "all";
  const visibleMeals = meal !== "all" ? [meal] : query.trim() ? MEALS.filter(value => filtered.some(entry => entry.meal === value)) : MEALS;
  return (
    <div className="food-journal">
      <div className="journal-toolbar">
        <div><span className="journal-kicker">สมุดบันทึกของคุณ</span><p>ทุกมื้ออยู่ที่นี่ เพิ่มและปรับปริมาณได้เสมอ</p></div>
        <div><button className="button secondary" onClick={onCamera}><Camera size={18}/>ถ่ายรูปอาหาร</button><button className="button primary" onClick={() => onAdd(meal === "all" ? quickMeal : meal)}><Plus size={19}/>เพิ่มอาหาร</button></div>
      </div>
      <JournalSummary summary={summary} configured={configured} formatKcal={formatKcal} onGoal={onGoal}/>
      <div className="journal-layout">
        <article className="card journal-book">
          <div className="card-heading"><h2><Utensils size={18}/>รายการอาหาร</h2><span className="journal-count">{summary.entries.length} รายการทั้งหมด</span></div>
          <label className="journal-search"><Search size={18}/><input aria-label="ค้นหาในบันทึกอาหาร" placeholder="ค้นหาอาหารที่บันทึกไว้…" value={query} onChange={event => setQuery(event.target.value)}/>{query && <button className="icon-button" aria-label="ล้างคำค้นในบันทึก" onClick={() => setQuery("")}><X size={16}/></button>}</label>
          <div className="meal-filters" role="group" aria-label="กรองตามมื้อ">
            {["all", ...MEALS].map(value => <button key={value} aria-pressed={meal === value} onClick={() => setMeal(value)}>{value === "all" ? "ทุกมื้อ" : value}<span>{value === "all" ? summary.entries.length : summary.entries.filter(entry => entry.meal === value).length}</span></button>)}
          </div>
          {isFiltered && <p className="journal-filter-note"><SlidersHorizontal size={13}/>แสดง {filtered.length} จาก {summary.entries.length} รายการ · ยอดด้านบนยังเป็นยอดรวมทั้งวัน</p>}
          {isFiltered && !filtered.length ? <div className="empty-state"><Search size={29}/><h3>ไม่พบรายการที่ตรงกัน</h3><p>ลองเปลี่ยนชื่ออาหารหรือเลือกมื้ออื่น</p><button className="button secondary" onClick={() => { setQuery(""); setMeal("all"); }}>แสดงทุกมื้อ</button></div> :
            <MealList entries={filtered} formatKcal={formatKcal} onAdd={onAdd} onRemove={onRemove} onUpdate={onUpdate} onUpdateCustom={onUpdateCustom} detailed visibleMeals={visibleMeals}/>}
          <div className="journal-book-footer"><ShieldCheck size={15}/><p>ตัวเลขเป็นค่าประมาณ · เปลี่ยนจำนวนเสิร์ฟได้ด้วยปุ่มดินสอ<br/>ข้อมูลอาหารเริ่มต้นยังไม่ผ่านการตรวจสอบ</p></div>
        </article>
        <aside className="journal-side">
          <article className="card recent-foods">
            <div className="card-heading"><h2><Clock3 size={18}/>บันทึกอีกครั้ง</h2></div>
            <p className="muted">เมนูที่คุณเคยบันทึก เพิ่มซ้ำได้ในคลิกเดียว</p>
            {recent.length ? <>
              <label className="quick-meal-label">เพิ่มลงมื้อ<select value={quickMeal} onChange={event => setQuickMeal(event.target.value)}>{MEALS.map(value => <option key={value}>{value}</option>)}</select></label>
              <div className="recent-list">{recent.map(food => <button key={food.id} aria-label={`เพิ่ม ${food.name} 1 เสิร์ฟ ลง${quickMeal}`} onClick={() => onQuickAdd(food.selection, quickMeal)}><FoodIcon name={food.icon}/><span><strong>{food.name}</strong><small>1 เสิร์ฟ · {formatKcal(food.kcal)} kcal</small></span><Plus size={17}/></button>)}</div>
            </> : <div className="recent-empty"><span><Utensils size={24}/></span><p>เมนูที่บันทึกจะมาอยู่ตรงนี้<br/>ช่วยให้มื้อถัดไปง่ายขึ้น</p><button className="text-button" onClick={() => onAdd(quickMeal)}><Plus size={15}/>บันทึกเมนูแรก</button></div>}
          </article>
          <article className="journal-tip"><span><Camera size={20}/></span><h3>ไม่อยากพิมพ์ชื่อเมนู?</h3><p>ถ่ายรูปอาหาร แล้วตรวจเมนูและปริมาณก่อนบันทึก การวิเคราะห์อัตโนมัติต้องเปิดใช้ AI ก่อน</p><button className="text-button" onClick={onCamera}>เปิดกล้องถ่ายอาหาร <Plus size={15}/></button></article>
        </aside>
      </div>
    </div>
  );
}
