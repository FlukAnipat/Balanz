"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { entryFood, foods } from "@/lib/health";
import type { FoodAnalysis } from "@/lib/vision";
import { MEALS } from "@/features/balanz/constants";
import { confirmPhotoDraft, photoDraft, type ConfirmedPhotoFood, type PhotoDraft } from "../lib/photo-review";
import { PhotoEstimateDetails } from "./photo-estimate-details";
import { Details } from "@/components/ui/details";
import { reviewUnavailableWarning } from "@/lib/ai-messages";

const confidenceLabels = { low: "ต่ำ", medium: "ปานกลาง", high: "สูง" };
export function PhotoReview({ analysis, initialMeal, formatKcal, onConfirm }: {
  analysis: FoodAnalysis; initialMeal: string; formatKcal: (value: number) => string;
  onConfirm: (items: ConfirmedPhotoFood[], meal: string) => void;
}) {
  const [drafts, setDrafts] = useState(() => analysis.items.map((item, i) => photoDraft(item, String(i))));
  const [meal, setMeal] = useState(initialMeal);
  const [reviewed, setReviewed] = useState(false);
  const confirmed = drafts.map(confirmPhotoDraft);
  const ready = drafts.length > 0 && confirmed.every(item => item !== null);
  function update(key: string, patch: Partial<PhotoDraft>) {
    setReviewed(false);
    setDrafts(values => values.map(value => value.key === key ? { ...value, ...patch } : value));
  }
  return <form className="photo-review" onSubmit={event => {
    event.preventDefault();
    if (reviewed && ready) onConfirm(confirmed.filter((item): item is ConfirmedPhotoFood => item !== null), meal);
  }}>
    <p className="field-help">ค่าประมาณจากภาพ · ตรวจเมนูและปริมาณก่อนบันทึก</p>
    {analysis.coverage !== "complete" && <p className="photo-warning">อาจตรวจไม่ครบทั้งจาน · เพิ่มรายการที่ขาดได้ด้านล่าง</p>}
    {analysis.warnings.filter(warning => warning !== reviewUnavailableWarning).map((warning, i) => <p className="field-help" key={i}>{warning}</p>)}
    <Details title="รายละเอียดภาพ"><p>{analysis.scene}</p>{analysis.warnings.includes(reviewUnavailableWarning) && <p>{reviewUnavailableWarning}</p>}</Details>
    {drafts.map(draft => {
      const estimate = draft.nutrition && draft.kcal === String(draft.nutrition.kcal) && draft.name === draft.originalName ? draft.nutrition : null;
      return <div className="suggestion" key={draft.key}>
      <div className="suggestion-heading"><strong>{draft.name || "เพิ่มรายการ"}</strong>
        <button type="button" className="icon-button" aria-label={`ลบผล ${draft.name}`} onClick={() => { setDrafts(values => values.filter(value => value.key !== draft.key)); setReviewed(false); }}><X size={16}/></button>
      </div>
      <p className="field-help">{draft.portion}</p>
      {estimate && <>
        <p className="photo-estimated-kcal">≈ {formatKcal(estimate.kcal * Number(draft.servings))} <small>kcal</small></p>
        <p className="field-help">ช่วงประมาณ {formatKcal(estimate.low * Number(draft.servings))}–{formatKcal(estimate.high * Number(draft.servings))} kcal · AI ประเมินจากภาพ</p>
        <PhotoEstimateDetails estimate={estimate} servings={Number(draft.servings) || 1} formatKcal={formatKcal}
          note={`ชนิดอาหาร: ${confidenceLabels[draft.confidence]} · ปริมาณ: ${confidenceLabels[draft.portionConfidence]}`}/>
      </>}
      <details className="food-extra-details" open={!draft.nutrition || undefined}><summary>ปรับชื่อ แคลอรี หรือปริมาณ</summary><div className="food-extra-content">
      <label>ชื่ออาหาร<input required maxLength={100} value={draft.name} onChange={event => update(draft.key, { name: event.target.value })}/></label>
      <div className="form-row">
        <label>แคลอรีต่อเสิร์ฟ (kcal)<input type="number" inputMode="decimal" required min="0" max="10000" step="any" placeholder="ยังไม่ทราบ · กรุณากรอก" value={draft.kcal} onChange={event => update(draft.key, { kcal: event.target.value })}/></label>
        <label>เสิร์ฟ<input required type="number" min=".25" max="5" step="any" value={draft.servings} onChange={event => update(draft.key, { servings: event.target.value })}/></label>
      </div>
      <p className="field-help">{draft.kcal.trim() && confirmPhotoDraft(draft) ? `≈ ${formatKcal(Number(draft.kcal) * Number(draft.servings))} kcal` : "ยังไม่รวมยอด · ต้องใส่แคลอรีก่อนบันทึก"} · {estimate ? "AI ประเมินให้แล้ว ไม่ต้องกรอกเอง" : "ค่าที่ปรับเอง"}</p>
      </div></details>
      <details className="food-extra-details"><summary>ใช้เมนูตัวอย่างแทน</summary>
        <div className="food-extra-content"><label>เมนูอ้างอิง<select value={draft.foodId} onChange={event => {
          const food = foods.find(food => food.id === Number(event.target.value));
          update(draft.key, food ? { foodId: food.id, name: food.name, kcal: String(food.kcal), servings: "1", nutrition: undefined } : { foodId: 0, nutrition: undefined });
        }}><option value={0}>กรอกแคลอรีเอง</option>{foods.map(food => <option key={food.id} value={food.id}>{food.name}</option>)}</select></label>
        <p className="field-help">เลือกเฉพาะเมนูที่ตรงจริง ๆ อย่าแทนอาหารทั้งจานด้วยไข่หรือเครื่องเคียง</p></div>
      </details>
    </div>; })}
    <button type="button" className="button secondary full" disabled={drafts.length >= 10} onClick={() => {
      setDrafts(values => [...values, { key: crypto.randomUUID(), name: "", kcal: "", servings: "1", foodId: 0, portion: "รายการที่เพิ่มเอง", confidence: "low", portionConfidence: "low" }]);
      setReviewed(false);
    }}><Plus size={17}/>เพิ่มอาหารที่ตกหล่น</button>
    <p className="photo-total">{ready ? `รวมรายการที่ตรวจแล้ว ${formatKcal(confirmed.reduce((sum, item) => sum + (item ? (entryFood(item)?.kcal ?? 0) * item.servings : 0), 0))} kcal` : "ยอดยังไม่ครบ · ตรวจแคลอรีทุกรายการก่อน"}</p>
    <label>บันทึกในมื้อ<select value={meal} onChange={event => setMeal(event.target.value)}>{MEALS.map(value => <option key={value}>{value}</option>)}</select></label>
    <label className="checkbox-label"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)}/><span>ตรวจแล้วว่าอาหารครบ และปริมาณตรงที่กิน</span></label>
    <button type="submit" className="button primary full" disabled={!ready || !reviewed}><Check size={18}/>ยืนยันบันทึก {drafts.length} รายการ</button>
  </form>;
}
