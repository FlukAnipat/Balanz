"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { formatDate } from "@/lib/format";
import { Details } from "@/components/ui/details";

export function WeightForm({ date, initialWeight, onSave }: { date: string; initialWeight: number; onSave: (weight: number) => void }) {
  const [weight, setWeight] = useState(String(initialWeight));
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(+weight); }}>
      <p className="muted">{formatDate(date)} · แนะนำชั่งตอนเช้าในสภาพใกล้เคียงกัน</p>
      <label>น้ำหนัก (กก.)<input required type="number" min={30} max={350} step=".1" value={weight} onChange={event => setWeight(event.target.value)}/></label>
      <Details title="คำแนะนำการชั่งน้ำหนัก"><p>ชั่งในเวลาและสภาพใกล้เคียงกัน ดูแนวโน้มมากกว่าตัวเลขวันเดียว การบันทึกน้ำหนักไม่เปลี่ยนเป้าแคลอรีอัตโนมัติ</p></Details>
      <button className="button primary full" type="submit">บันทึกน้ำหนัก <Check size={18}/></button>
    </form>
  );
}
