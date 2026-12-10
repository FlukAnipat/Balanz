import { ArrowRight, Heart, Plus, Scale, Target, CalendarCheck } from "lucide-react";
import { SculptedIcon } from "@/components/ui/sculpted-icon";
import { GOAL_NAMES } from "@/features/balanz/constants";
import type { FormatKcal, OpenModal } from "@/features/balanz/types";
import { getWeekSummary, type DaySummary } from "@/lib/diary";
import type { Store } from "@/lib/health";
import { WeightChart } from "./components/weight-chart";
import { ActivityCalendar } from "./components/activity-calendar";

export function ProgressView({ store, summary, date, formatKcal, open, onSelectDate, onShowFood }: {
  store: Store; summary: DaySummary; date: string; formatKcal: FormatKcal; open: OpenModal;
  onSelectDate: (date: string) => void; onShowFood: () => void;
}) {
  const week = getWeekSummary(store.entries, date);
  return (
    <>
      <div className="progress-stats">
        <article className="card"><div className="stat-heading"><span>น้ำหนักล่าสุด</span><SculptedIcon size="small"><Scale size={18}/></SculptedIcon></div><strong className="weight-summary">{summary.weights.at(-1)?.value ?? "—"} <small>กก.</small></strong><button className="text-button" onClick={() => open("weight")}><Plus size={17}/>บันทึกน้ำหนัก</button></article>
        <article className="card"><div className="stat-heading"><span>เป้าหมายปัจจุบัน</span><SculptedIcon size="small"><Target size={18}/></SculptedIcon></div><strong className="goal-stat">{GOAL_NAMES[store.profile.goal]}</strong><button className="text-button" onClick={() => open("profile")}>ปรับเป้าหมาย <ArrowRight size={16}/></button></article>
        <article className="card"><div className="stat-heading"><span>บันทึกอาหารแล้ว</span><SculptedIcon size="small"><CalendarCheck size={18}/></SculptedIcon></div><strong>{new Set(store.entries.map(entry => entry.date)).size} <small>วัน</small></strong><p className="muted">ทีละมื้อ ทุกวัน</p></article>
      </div>
      <ActivityCalendar store={store} date={date} onSelect={onSelectDate} onShowFood={onShowFood} formatKcal={formatKcal} open={open}/>
      <article className="card">
        <div className="card-heading"><h2>แนวโน้มน้ำหนัก</h2><button className="button secondary" onClick={() => open("weight")}><Plus size={17}/>บันทึกน้ำหนัก</button></div>
        <WeightChart weights={summary.weights} onAdd={() => open("weight")}/>
      </article>
      <article className="card weekly-card">
        <h2>7 วันย้อนหลัง</h2><p className="muted">แสดงเฉพาะที่บันทึก อาจยังไม่ครบทุกมื้อ</p>
        <div className="week-bars">
          {week.map(day => <div key={day.date}><span>{day.logged ? formatKcal(day.kcal) : "—"}</span><div className="week-bar-track"><i style={{ height: `${day.logged ? Math.min(100, Math.max(4, day.kcal / summary.target.kcal * 100)) : 0}%` }}/></div><small>{new Date(day.date + "T12:00:00").toLocaleDateString("th-TH", { weekday: "short" })}</small></div>)}
        </div>
      </article>
      <div className="info-inline"><Heart size={18}/><p>การลีนควรทำควบคู่เวทเทรนนิ่ง โปรตีนเพียงพอ และพักผ่อน ตัวเลขจากแอปไม่ใช่การวินิจฉัยสุขภาพ</p></div>
    </>
  );
}
