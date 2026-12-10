"use client";

import { useRef, useState } from "react";
import { Check, Footprints, Upload } from "lucide-react";
import type { StepDay } from "@/lib/health";
import { formatDate } from "@/lib/format";
import { parseStepImport } from "@/lib/steps";
import { Details } from "@/components/ui/details";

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
      <div className="health-intro"><span><Footprints size={30}/></span><div><h3>บันทึกการเดิน</h3><p>กรอกยอดหรือนำเข้าไฟล์ · ยังไม่ซิงก์อัตโนมัติ</p></div></div>
      <form onSubmit={event => {
        event.preventDefault();
        const value = Number(steps);
        if (Number.isInteger(value) && value >= 0 && value <= 100000) onSave(value);
      }}>
        <label>ยอดรวมก้าวของ {formatDate(date)}<input required type="number" min={0} max={100000} step={1} value={steps} onChange={event => setSteps(event.target.value)} placeholder="เช่น 6500"/></label>
        <button className="button primary full" type="submit"><Check size={18}/>บันทึกยอดรวมของวันที่เลือก</button>
      </form>
      <div className="section-divider"/>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={event => { void importFile(event.target.files?.[0]); event.target.value = ""; }}/>
      <button className="button secondary full" onClick={() => input.current?.click()}><Upload size={18}/>นำเข้าไฟล์จำนวนก้าว (.json)</button>
      <p className="field-help">นำเข้าวันเดิมจะแทนยอดเดิม ไม่บวกซ้ำ</p>
      <Details title="วิธีเตรียมไฟล์"><p>ใช้ยอดรวมรายวันจาก Shortcuts หรือแอปสุขภาพ ตามวันที่ในเครื่อง อย่ารวมข้อมูลซ้ำจาก iPhone กับ Apple Watch</p>
        <pre>{JSON.stringify({ version: 1, days: [{ date, steps: 6500 }] }, null, 2)}</pre>
        <p>Balanz ยังอ่าน Apple Health โดยตรงไม่ได้ การนำเข้าไม่เพิ่มเป้าแคลอรีอาหาร</p>
      </Details>
      {error && <p className="notice" role="alert">{error}</p>}
      {day && <button className="danger-button" onClick={() => { onRemove(); setSteps(""); }}>ลบข้อมูลการเดินของวันที่เลือก</button>}
    </>
  );
}
