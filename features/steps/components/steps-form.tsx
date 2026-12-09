"use client";

import { useRef, useState } from "react";
import { Check, Footprints, Upload } from "lucide-react";
import type { StepDay } from "@/lib/health";
import { formatDate } from "@/lib/format";
import { parseStepImport } from "@/lib/steps";

export function StepsForm({ date, day, onSave, onImport, onRemove }: {
  date: string; day: StepDay | undefined;
  onSave: (steps: number) => void; onImport: (days: StepDay[]) => void; onRemove: () => void;
}) {
  const [steps, setSteps] = useState(day ? String(day.steps) : "");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 500000) throw new Error("ไฟล์ต้องไม่เกิน 500 KB");
      const days = parseStepImport(JSON.parse(await file.text()));
      onImport(days);
      const selectedDay = days.find(item => item.date === date);
      if (selectedDay) setSteps(String(selectedDay.steps));
      setError("");
    } catch (error) { setError(error instanceof Error ? error.message : "นำเข้าไม่สำเร็จ"); }
  }
  return (
    <>
      <div className="health-intro"><span><Footprints size={30}/></span><div><h3>ทุกก้าวช่วยให้เห็นภาพชัดขึ้น</h3><p>สถานะ: ยังไม่ได้เชื่อมซิงก์อัตโนมัติกับ iOS</p></div></div>
      <div className="info-box">เว็บและ PWA อ่าน Apple Health / HealthKit โดยตรงไม่ได้ ต้องใช้แอปตัวกลางหรือ iOS Shortcuts ที่คุณอนุญาตก่อน ตอนนี้รองรับกรอกเองและนำเข้าไฟล์ JSON เท่านั้น</div>
      <form onSubmit={event => {
        event.preventDefault();
        const value = Number(steps);
        if (Number.isInteger(value) && value >= 0 && value <= 100000) onSave(value);
      }}>
        <label>ยอดรวมก้าวของ {formatDate(date)}<input required type="number" min={0} max={100000} step={1} value={steps} onChange={event => setSteps(event.target.value)} placeholder="เช่น 6500"/></label>
        <button className="button primary full" type="submit"><Check size={18}/>บันทึกยอดรวมของวันที่เลือก</button>
      </form>
      <div className="section-divider"/>
      <h3>นำเข้าจาก iOS Shortcuts / แอปสุขภาพ</h3>
      <p className="field-help">ไฟล์ JSON ต้องเป็นยอดรวมรายวันใน timezone ของคุณ ไม่นำ sample ที่ซ้ำจาก iPhone และ Apple Watch มาบวกกัน</p>
      <pre>{JSON.stringify({ version: 1, days: [{ date, steps: 6500 }] }, null, 2)}</pre>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={event => { void importFile(event.target.files?.[0]); event.target.value = ""; }}/>
      <button className="button secondary full" onClick={() => input.current?.click()}><Upload size={18}/>นำเข้าไฟล์จำนวนก้าว (.json)</button>
      {error && <p className="notice" role="alert">{error}</p>}
      <p className="info-box">นำเข้าวันเดิมจะทับยอดเดิม ไม่บวกซ้ำ และจะไม่เพิ่มแคลที่กินได้อัตโนมัติ การซิงก์รายวันแบบอัตโนมัติต้องเพิ่ม backend ที่ยืนยันตัวตนก่อน</p>
      {day && <button className="danger-button" onClick={() => { onRemove(); setSteps(""); }}>ลบข้อมูลการเดินของวันที่เลือก</button>}
    </>
  );
}
