import { ArrowDown, ShieldCheck } from "lucide-react";

export function PrivacyPanel({ onExport, onDelete }: { onExport: () => void; onDelete: () => void }) {
  return (
    <div className="help-content">
      <ShieldCheck size={32}/>
      <h3>ข้อมูลของคุณ อยู่กับคุณ</h3>
      <p>ข้อมูลอาหาร น้ำหนัก และการเดินเก็บใน localStorage ของเบราว์เซอร์นี้ ไม่ซิงก์ข้ามเครื่อง และอาจหายเมื่อล้างข้อมูล คนที่ใช้เบราว์เซอร์เดียวกันอาจเห็นได้</p>
      <p>รูปส่งไปผู้ให้บริการที่ระบุในหน้ากล้อง เมื่อคุณยินยอมและกดวิเคราะห์ ใช้ Gemini เป็นหลัก และส่งต่อ OpenRouter เป็นสำรองเฉพาะเมื่อคุณอนุญาต Balanz ไม่เก็บรูปไว้ แต่บริการภายนอกมีนโยบายข้อมูลของตนเอง โดย free tier อาจใช้ข้อมูลเพื่อปรับปรุงบริการ ห้ามส่งข้อมูลสุขภาพหรือข้อมูลส่วนตัวที่อ่อนไหว</p>
      <h3>สุขภาพมาก่อนตัวเลข</h3>
      <p>ข้อมูลอาหาร 12 เมนูเป็นค่าประมาณ ไม่ใช่ฐานอาหารที่ผ่านการตรวจสอบ แอปไม่ใช่คำแนะนำทางการแพทย์ ยังไม่มี Adaptive TDEE และยังไม่ได้ซิงก์ Apple Health อัตโนมัติ</p>
      <button className="button secondary full" onClick={onExport}><ArrowDown size={18}/>ดาวน์โหลดข้อมูลสำรอง JSON</button>
      <p className="field-help">สำรองเพื่อเก็บข้อมูลไว้ ยังไม่มีระบบกู้คืนไฟล์สำรองทั้งหมด</p>
      <button className="danger-button" onClick={() => { if (confirm("ลบข้อมูล Balanz ทั้งหมดในเบราว์เซอร์นี้? ไม่สามารถย้อนกลับได้")) onDelete(); }}>ลบข้อมูลของฉันทั้งหมด</button>
    </div>
  );
}
