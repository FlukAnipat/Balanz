import { Camera, ChevronRight, Flame, Plus, Settings } from "lucide-react";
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
        <div className="energy-main">
          <div className="energy-heading"><span className="section-label"><Flame size={18}/>พลังงานวันนี้</span><button className="goal-pill" onClick={() => open("profile")}>{GOAL_NAMES[profile.goal]} <ChevronRight size={14}/></button></div>
          <div className="energy-values">
            <div><p>กินไปแล้ว</p><strong>{formatKcal(totals.kcal)}<small> kcal</small></strong></div>
            <span className="energy-divider">/</span>
            <div className="target-value"><p>{configured ? "เป้าหมายต่อวัน" : "เป้าหมายตัวอย่าง"}</p><strong>{formatKcal(target.kcal)}<small> kcal</small></strong></div>
          </div>
          <div className="energy-progress" role="progressbar" aria-label="พลังงานที่กินเทียบเป้าหมาย" aria-valuemin={0} aria-valuemax={target.kcal} aria-valuenow={Math.min(Math.round(totals.kcal), target.kcal)}>
            <span style={{ width: `${Math.min(100, totals.kcal / target.kcal * 100)}%` }}/>
          </div>
          <p className="energy-note">{entries.length ? `บันทึกแล้ว ${entries.length} รายการ` : "ยังไม่ได้บันทึกอาหารวันนี้"}<span>ไม่บวกแคลกิจกรรมกลับเข้าเป้า</span></p>
        </div>
        <div className="remaining">
          <span>{over ? "มากกว่าเป้าวันนี้" : "เหลือจากเป้าวันนี้"}</span><strong>{formatKcal(Math.abs(remaining))}</strong><small>kcal</small>
          <p>{over ? "วันเดียวไม่กำหนดผลลัพธ์\nกลับมากินตามปกติได้ในมื้อถัดไป" : "เลือกมื้อถัดไปได้สบาย ๆ\nไม่จำเป็นต้องกินให้ตรงทุกตัวเลข"}</p>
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
