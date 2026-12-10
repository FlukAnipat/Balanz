"use client";

import { useState } from "react";
import { Check, Flame } from "lucide-react";
import type { FormatKcal } from "@/features/balanz/types";
import { activities } from "@/lib/health";
import { ActivityIcon } from "@/components/icons/domain-icons";
import { Details } from "@/components/ui/details";

export function ExerciseForm({ weight, formatKcal, onSave }: {
  weight: number; formatKcal: FormatKcal; onSave: (activity: number, minutes: number) => void;
}) {
  const [activity, setActivity] = useState(0);
  const [minutes, setMinutes] = useState(30);
  return (
    <form onSubmit={event => { event.preventDefault(); onSave(activity, minutes); }}>
      <div className="activity-selector"><ActivityIcon name={activities[activity].icon}/><label>กิจกรรม<select value={activity} onChange={event => setActivity(+event.target.value)}>{activities.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}</select></label></div>
      <label>ระยะเวลา (นาที)<input required type="number" min={1} max={480} value={minutes || ""} onChange={event => setMinutes(+event.target.value)}/></label>
      <div className="exercise-estimate"><Flame/>ประมาณ <strong>{formatKcal(activities[activity].met * weight * minutes / 60)}</strong> kcal</div>
      <Details title="เกี่ยวกับแคลอรีกิจกรรม"><p>คำนวณจากชนิดกิจกรรม น้ำหนัก และเวลา เป็นค่าประมาณ และไม่เพิ่มเป้าอาหารอัตโนมัติ</p></Details>
      <button className="button primary full" type="submit">บันทึกกิจกรรม <Check size={18}/></button>
    </form>
  );
}
