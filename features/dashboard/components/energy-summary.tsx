import { Camera, ChevronRight, Flame, Plus, Settings, ShieldCheck } from "lucide-react";
import { ProgressRing } from "@/components/ui/progress-ring";
import { GOAL_NAMES } from "@/features/balanz/constants";
import type { FormatKcal, OpenModal } from "@/features/balanz/types";
import type { DaySummary } from "@/lib/diary";
import type { Profile } from "@/lib/health";

export function EnergySummary({ summary, profile, configured, formatKcal, open }: {
  summary: DaySummary; profile: Profile; configured: boolean; formatKcal: FormatKcal; open: OpenModal;
}) {
  const { target, totals, entries } = summary;
  const remaining = target.kcal - totals.kcal;
  const over = remaining < 0;
  return (
    <>
      <section className={`energy-card ${over ? "over-target" : ""}`} aria-label="สรุปพลังงานวันนี้">
        <header className="energy-heading">
          <span className="section-label"><span className="energy-icon"><Flame size={18}/></span>พลังงานวันนี้</span>
          <button className="goal-pill" onClick={() => open("profile")}>{GOAL_NAMES[profile.goal]} <ChevronRight size={14}/></button>
        </header>
        <div className="energy-body">
          <div className="remaining">
            <ProgressRing value={totals.kcal} target={target.kcal} label="พลังงานที่กินเทียบเป้าหมาย"
              hideValue={profile.hideCalories} color={over ? "var(--warm)" : undefined}>
              <span className="ring-center-icon"><Flame size={19}/></span>
              <span className="remaining-label">{over ? "มากกว่าเป้าวันนี้" : "เหลือจากเป้าวันนี้"}</span>
              <strong>{formatKcal(Math.abs(remaining))}</strong>
              <small>kcal</small>
            </ProgressRing>
            <p className="energy-status">{over ? "วันเดียวไม่กำหนดผลลัพธ์ กลับมากินตามปกติได้เสมอ" : "สมดุลที่ดี ไม่จำเป็นต้องตรงทุกตัวเลข"}</p>
          </div>
          <div className="energy-details">
            <div className="energy-intro"><span>YOUR DAILY BALANCE</span><h3>เติมพลังให้พอดี กับวันที่เป็นคุณ</h3><p>บันทึกทีละมื้อ แล้วค่อย ๆ ไปถึงเป้าหมาย</p></div>
            <div className="energy-stats">
              <div className="energy-stat"><p><i className="intake-dot"/>กินไปแล้ว</p><strong>{formatKcal(totals.kcal)}<small> kcal</small></strong></div>
              <div className="energy-stat target-stat"><p><i/>{configured ? "เป้าหมายต่อวัน" : "เป้าหมายตัวอย่าง"}</p><strong>{formatKcal(target.kcal)}<small> kcal</small></strong></div>
            </div>
            <div className="energy-meta"><span className="entry-count">{entries.length ? `บันทึกแล้ว ${entries.length} รายการ` : "เริ่มจากบันทึกมื้อแรกของวันนี้"}</span><p><ShieldCheck size={14}/>ไม่บวกแคลกิจกรรมกลับเข้าเป้า ป้องกันการนับซ้ำ</p></div>
          </div>
        </div>
      </section>
      <div className="quick-actions">
        <button className="button primary" onClick={() => open("food")}><Plus size={20}/>เพิ่มอาหาร</button>
        <button className="button secondary scan-food" onClick={() => open("camera")}><Camera size={20}/>ถ่ายรูปหาแคล</button>
        <button className="button subtle" onClick={() => open("profile")}><Settings size={18}/><span>ปรับเป้าหมาย</span></button>
      </div>
    </>
  );
}
