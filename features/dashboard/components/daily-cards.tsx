import { Droplets, Dumbbell, Footprints, Plus, ShieldCheck, Smartphone, X } from "lucide-react";
import type { FormatKcal } from "@/features/balanz/types";
import type { DaySummary } from "@/lib/diary";
import { formatNumber } from "@/lib/format";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ActivityIcon } from "@/components/icons/domain-icons";
import { activities } from "@/lib/health";

export function MacroCard({ summary }: { summary: DaySummary }) {
  const { totals, target } = summary;
  const macros = [
    { name: "โปรตีน", value: totals.p, target: target.protein, color: "var(--protein)", hint: "ช่วยรักษากล้ามเนื้อ" },
    { name: "คาร์บ", value: totals.c, target: target.carbs, color: "var(--carbs)", hint: "พลังงานสำหรับทุกวัน" },
    { name: "ไขมัน", value: totals.f, target: target.fat, color: "var(--fat)", hint: "สมดุลที่ร่างกายต้องการ" },
  ];
  return (
    <article className="card macro-card">
      <div className="card-heading"><h2>สารอาหารวันนี้</h2><span className="muted">กรัม</span></div>
      <div className="macro-grid">
        {macros.map(macro => (
          <div className="macro" key={macro.name}>
            <span>{macro.name}</span>
            <ProgressRing value={macro.value} target={macro.target} label={`${macro.name}ที่ได้รับเทียบเป้าหมาย`} size={86} stroke={9} color={macro.color}>
              <strong>{formatNumber(macro.value)}</strong><small>กรัม</small>
            </ProgressRing>
            <span className="macro-target">เป้า {macro.target} g</span>
            <p>{macro.hint}</p>
          </div>
        ))}
      </div>
      {summary.incompleteNutrition && <p className="field-help">สารอาหารยังไม่ครบทุกเมนู · วงแหวนรวมเฉพาะค่าที่ทราบ ไม่ได้หมายความว่ารายการที่เว้นว่างมี 0 กรัม</p>}
    </article>
  );
}

export function StepsCard({ day, onManage }: { day: DaySummary["stepDay"]; onManage: () => void }) {
  return (
    <article className="card steps-card">
      <div className="card-heading"><h2><Footprints size={20}/>การเดินวันนี้</h2><span className={`connection-badge ${day ? "has-data" : ""}`}>{day ? (day.source === "import" ? "นำเข้าจากไฟล์" : "กรอกเอง") : "ยังไม่เชื่อมต่อ"}</span></div>
      <div className="step-number">{day ? formatNumber(day.steps) : "—"} <small>ก้าว</small></div>
      <p>{day ? `อัปเดต ${new Date(day.updatedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} · ไม่ใช่การซิงก์อัตโนมัติ` : "นำเข้าข้อมูลจาก iOS Shortcuts หรือกรอกยอดรวม"}</p>
      <button className="button secondary full" onClick={onManage}><Smartphone size={18}/>{day ? "จัดการข้อมูลการเดิน" : "เพิ่มข้อมูลการเดิน"}</button>
      <div className="info-inline"><ShieldCheck size={16}/><span>ใช้ประกอบภาพรวม ไม่เพิ่มเป้าอาหารซ้ำกับ TDEE</span></div>
    </article>
  );
}

export function WaterCard({ water, target, onChange }: { water: number; target: number; onChange: (amount: number) => void }) {
  return (
    <article className="card water-card">
      <div className="card-heading"><h2><Droplets size={20}/>น้ำดื่ม</h2><span className="muted">เป้า {target / 1000} ลิตร</span></div>
      <div className="water-number">{(water / 1000).toFixed(2)} <small>ลิตร</small></div>
      <div className="water-track"><i style={{ width: `${Math.min(water / target * 100, 100)}%` }}/></div>
      <div className="water-actions">
        <button className="button secondary" disabled={!water} aria-label="ลดน้ำ 250 มิลลิลิตร" onClick={() => onChange(-250)}>−</button>
        <button className="button secondary" onClick={() => onChange(250)}><Plus size={17}/>ดื่มน้ำ 250 มล.</button>
      </div>
    </article>
  );
}

export function MovementCard({ exercises, burned, formatKcal, onAdd, onRemove }: {
  exercises: DaySummary["exercises"]; burned: number; formatKcal: FormatKcal; onAdd: () => void; onRemove: (id: string) => void;
}) {
  return (
    <article className="card movement-card">
      <div className="card-heading"><h2><Dumbbell size={20}/>ออกกำลังกาย</h2></div>
      <div className="movement-main"><strong>{exercises.reduce((sum, exercise) => sum + exercise.minutes, 0)} <small>นาที</small></strong><span>≈ {formatKcal(burned)} kcal</span></div>
      {exercises.map(exercise => <div className="exercise-row" key={exercise.id}><ActivityIcon name={activities.find(item => item.name === exercise.name)?.icon}/><span>{exercise.name} · {exercise.minutes} นาที</span><button className="icon-button" aria-label={`ลบ ${exercise.name}`} onClick={() => onRemove(exercise.id)}><X size={16}/></button></div>)}
      <button className="text-button" onClick={onAdd}><Plus size={17}/>บันทึกกิจกรรม</button>
    </article>
  );
}
