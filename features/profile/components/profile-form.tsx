"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { GOAL_NAMES } from "@/features/balanz/constants";
import { calculate, type Profile } from "@/lib/health";
import { formatNumber } from "@/lib/format";

export function ProfileForm({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const [draft, setDraft] = useState(profile);
  const target = calculate(draft);
  const preview = [{ label: "BMR", value: target.bmr }, { label: "TDEE", value: target.tdee }, { label: "เป้าต่อวัน", value: target.kcal }];
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(draft); }}>
      <p className="muted">สำหรับผู้ใหญ่อายุ 18 ปีขึ้นไป เป้าหมายเป็นค่าประมาณ ไม่ใช่คำแนะนำทางการแพทย์</p>
      <label>ชื่อเล่น<input required maxLength={25} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })}/></label>
      <div className="form-row">
        <label>เพศที่ใช้คำนวณสูตร<select value={draft.sex} onChange={event => setDraft({ ...draft, sex: event.target.value as Profile["sex"] })}><option value="female">หญิง</option><option value="male">ชาย</option></select></label>
        <label>อายุ (ปี)<input required type="number" min={18} max={100} value={draft.age || ""} onChange={event => setDraft({ ...draft, age: +event.target.value })}/></label>
      </div>
      <div className="form-row">
        <label>ส่วนสูง (ซม.)<input required type="number" min={100} max={250} value={draft.height || ""} onChange={event => setDraft({ ...draft, height: +event.target.value })}/></label>
        <label>น้ำหนัก (กก.)<input required type="number" min={30} max={350} step=".1" value={draft.weight || ""} onChange={event => setDraft({ ...draft, weight: +event.target.value })}/></label>
      </div>
      <label>เป้าหมาย<select value={draft.goal} onChange={event => setDraft({ ...draft, goal: event.target.value as Profile["goal"] })}>{Object.entries(GOAL_NAMES).map(([key, value]) => <option value={key} key={key}>{value}</option>)}</select></label>
      <label>กิจกรรมโดยรวม (รวมการเดินและออกกำลังกาย)<select value={draft.activity} onChange={event => setDraft({ ...draft, activity: +event.target.value })}>
        <option value={1.2}>นั่งเป็นหลัก · เคลื่อนไหวน้อย</option>
        <option value={1.375}>เล็กน้อย · ออกกำลังกาย 1–3 วัน/สัปดาห์</option>
        <option value={1.55}>ปานกลาง · 3–5 วัน/สัปดาห์</option>
        <option value={1.725}>มาก · 6–7 วัน/สัปดาห์</option>
        <option value={1.9}>งานใช้แรงมาก / นักกีฬา</option>
      </select></label>
      <div className="info-box">ลดน้ำหนัก: ประมาณ −300 kcal · ลีน: −200 kcal และโปรตีน 2 g/kg · ไม่ลดเป้าหาก BMI ต่ำกว่า 18.5</div>
      <div className="calculation-preview">{preview.map(item => <div key={item.label}><span>{item.label}</span><strong>{draft.hideCalories ? "—" : formatNumber(item.value)}</strong><small>kcal</small></div>)}</div>
      <label className="checkbox-label"><input type="checkbox" checked={draft.hideCalories} onChange={event => setDraft({ ...draft, hideCalories: event.target.checked })}/>ซ่อนตัวเลขแคลอรี</label>
      <p className="field-help">ไม่ตั้งเป้าต่ำกว่า BMR และ 1,200 (หญิง) / 1,500 (ชาย) kcal แต่ไม่ได้รับรองความปลอดภัยเฉพาะบุคคล การตั้งครรภ์ ให้นม มีโรคประจำตัวหรือประวัติการกินผิดปกติ ควรปรึกษาผู้เชี่ยวชาญ</p>
      <button className="button primary full" type="submit"><Check size={18}/>บันทึกและเริ่มดูแลตัวเอง</button>
    </form>
  );
}
