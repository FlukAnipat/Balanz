import { Plus, TrendingUp } from "lucide-react";
import type { Weight } from "@/lib/health";
import { getWeightSeries } from "@/lib/diary";

export function WeightChart({ weights, onAdd }: { weights: Weight[]; onAdd: () => void }) {
  const series = getWeightSeries(weights);
  if (!series.length) {
    return <div className="empty-state"><TrendingUp size={32}/><h3>เริ่มเห็นความคืบหน้าทีละนิด</h3><p>บันทึกน้ำหนักอย่างน้อย 2 วัน เพื่อดูแนวโน้ม</p><button className="button secondary" onClick={onAdd}><Plus size={17}/>บันทึกน้ำหนัก</button></div>;
  }
  return (
    <div className="weight-chart">
      <svg viewBox="0 0 700 210" role="img" aria-label="แนวโน้มน้ำหนัก EWMA">
        {[40, 100, 160].map(y => <line key={y} x1="30" x2="670" y1={y} y2={y} className="chart-grid"/>)}
        <polyline points={series.map(point => `${point.x},${point.y}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round"/>
        {series.map(point => <g key={point.date}><circle cx={point.x} cy={point.y} r="4" fill="var(--accent)"><title>{point.date}: {point.value} กก.</title></circle><text x={point.x} y="200" textAnchor="middle">{point.date.slice(5)}</text></g>)}
      </svg>
      <p>น้ำหนักเฉลี่ยถ่วงน้ำหนัก (EWMA) · 14 บันทึกล่าสุด ไม่ใช่จำนวนวันคงที่</p>
    </div>
  );
}
