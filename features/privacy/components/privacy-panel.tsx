import { ArrowDown, ShieldCheck } from "lucide-react";

export function PrivacyPanel({ onExport, onDelete }: { onExport: () => void; onDelete: () => void }) {
  return (
    <div className="help-content">
      <ShieldCheck size={32}/>
      <h3>ข้อมูลของคุณ อยู่กับคุณ</h3>
      <p>ประวัติสุขภาพเก็บในเบราว์เซอร์นี้ ไม่ซิงก์ข้ามเครื่อง ล้างข้อมูลแล้วประวัติอาจหาย และคนที่ใช้เครื่องร่วมกันอาจเข้าถึงได้</p>
      <h3>รูปอาหารและ AI</h3>
      <p>ส่งรูปให้ Google Gemini หรือบริการที่ระบุ เมื่อคุณยินยอมและกดวิเคราะห์เท่านั้น ใช้ OpenRouter สำรองเฉพาะเมื่อคุณอนุญาตแยกต่างหาก</p>
      <p>Balanz ไม่เก็บรูป แต่ผู้ให้บริการอาจใช้รูปเพื่อปรับปรุงบริการตามนโยบายของตน หลีกเลี่ยงรูปที่มีใบหน้าหรือข้อมูลส่วนตัว</p>
      <h3>สุขภาพมาก่อนตัวเลข</h3>
      <p>แคลอรีและเป้าหมายเป็นค่าประมาณ ไม่ใช่คำแนะนำทางการแพทย์ เมนูตัวอย่างยังไม่ผ่านการตรวจสอบ และ AI อาจมองอาหารหรือกะปริมาณผิดได้</p>
      <button className="button secondary full" onClick={onExport}><ArrowDown size={18}/>ดาวน์โหลดข้อมูลสำรอง</button>
      <p className="field-help">สำรองเพื่อเก็บข้อมูลไว้ ยังไม่มีระบบกู้คืนไฟล์สำรองทั้งหมด</p>
      <button className="danger-button" onClick={() => { if (confirm("ลบข้อมูล Balanz ทั้งหมดในเบราว์เซอร์นี้? ไม่สามารถย้อนกลับได้")) onDelete(); }}>ลบข้อมูลของฉันทั้งหมด</button>
    </div>
  );
}
