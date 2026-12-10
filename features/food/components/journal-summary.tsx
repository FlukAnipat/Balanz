import { ChevronRight } from "lucide-react";
import type { FormatKcal } from "@/features/balanz/types";
import type { DaySummary } from "@/lib/diary";
import { formatNumber } from "@/lib/format";

export function JournalSummary({ summary, configured, formatKcal, onGoal }: {
  summary: DaySummary; configured: boolean; formatKcal: FormatKcal; onGoal: () => void;
}) {
  const remaining = summary.target.kcal - summary.totals.kcal;
  return (
    <section className="journal-summary" aria-label="ยอดรวมอาหารทั้งวัน">
      <div><span>พลังงานที่บันทึก</span><strong>{formatKcal(summary.totals.kcal)} <small>kcal</small></strong></div>
      <div className={remaining < 0 ? "journal-over" : ""}><span>{remaining < 0 ? "มากกว่าเป้าวันนี้" : "เหลือจากเป้าวันนี้"}</span><strong>{formatKcal(Math.abs(remaining))} <small>kcal</small></strong></div>
      <div><span>{summary.incompleteNutrition ? "โปรตีนเฉพาะที่ทราบ" : "โปรตีนรวม"}</span><strong>{formatNumber(summary.totals.p)} <small>/ {summary.target.protein} g</small></strong>{summary.incompleteNutrition && <small>บางรายการยังไม่ระบุสารอาหาร</small>}</div>
      <div><span>มื้อที่มีบันทึก</span><strong>{new Set(summary.entries.map(entry => entry.meal)).size} <small>/ 4 มื้อ</small></strong></div>
      <button onClick={onGoal}>{configured ? "ดูเป้าหมาย" : "เป้ายังเป็นตัวอย่าง · ตั้งค่าของคุณ"}<ChevronRight size={14}/></button>
    </section>
  );
}
