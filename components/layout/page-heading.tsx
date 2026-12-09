import { ArrowRight, ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import type { Tab } from "@/features/balanz/types";
import { localDate } from "@/lib/health";
import { formatDate } from "@/lib/format";

export function PageHeading({ tab, name, date, changeDate }: { tab: Tab; name: string; date: string; changeDate: (offset: number) => void }) {
  const title = tab === "today" ? (name === "คุณ" ? "วันนี้ของคุณ" : `สวัสดี, ${name}`) : tab === "food" ? "บันทึกอาหาร" : "ความคืบหน้าของคุณ";
  const description = tab === "today" ? "กินให้พอดี ขยับอีกนิด ค่อย ๆ ไปถึงเป้าหมาย" : tab === "food" ? "จัดการทุกมื้อ ค้นหารายการ และปรับปริมาณที่กินได้ที่นี่" : "มองแนวโน้มระยะยาว ไม่ตัดสินตัวเองจากวันเดียว";
  return (
    <section className="page-heading">
      <div><p className="eyebrow">{tab === "food" ? "YOUR FOOD JOURNAL" : tab === "progress" ? "YOUR PROGRESS" : "YOUR DAILY BALANCE"}</p><h1>{title}</h1><p>{description}</p></div>
      <div className="date-control">
        <button aria-label="วันก่อนหน้า" onClick={() => changeDate(-1)}><ChevronLeft size={18}/></button>
        <span>{date === localDate() ? "วันนี้ · " : ""}{formatDate(date)}</span>
        <button disabled={date >= localDate()} aria-label="วันถัดไป" onClick={() => changeDate(1)}><ChevronRight size={18}/></button>
      </div>
    </section>
  );
}

export function SetupBanner({ onSetup }: { onSetup: () => void }) {
  return <div className="setup-banner"><span className="setup-icon"><Leaf size={23}/></span><div><strong>ตั้งเป้าหมายให้ตรงกับร่างกายคุณก่อน</strong><p>ตอนนี้เป็นตัวเลขตัวอย่าง ยังไม่ใช่เป้าหมายเฉพาะบุคคล</p></div><button className="button primary" onClick={onSetup}>ตั้งค่าเป้าหมาย <ArrowRight size={17}/></button></div>;
}

export function AppFooter({ onHelp }: { onHelp: () => void }) {
  return <footer><span><Leaf size={15}/>บาลานซ์ที่ดี เริ่มจากวันนี้</span><button onClick={onHelp}>ความเป็นส่วนตัวและข้อควรรู้</button></footer>;
}
