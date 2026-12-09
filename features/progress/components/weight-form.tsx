"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { formatDate } from "@/lib/format";

export function WeightForm({ date, initialWeight, onSave }: { date: string; initialWeight: number; onSave: (weight: number) => void }) {
  const [weight, setWeight] = useState(String(initialWeight));
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(+weight); }}>
      <p className="muted">{formatDate(date)} · แนะนำชั่งตอนเช้าในสภาพใกล้เคียงกัน</p>
      <label>น้ำหนัก (กก.)<input required type="number" min={30} max={350} step=".1" value={weight} onChange={event => setWeight(event.target.value)}/></label>
      <p className="info-box">น้ำหนักขึ้นลงได้จากน้ำในร่างกายและอาหาร ดูแนวโน้มระยะยาว ไม่ใช่ตัวเลขวันเดียว บันทึกนี้ไม่ปรับเป้าพลังงานอัตโนมัติ</p>
      <button className="button primary full" type="submit">บันทึกน้ำหนัก <Check size={18}/></button>
    </form>
  );
}
