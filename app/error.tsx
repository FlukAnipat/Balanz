"use client";

import { RefreshCw, ShieldCheck } from "lucide-react";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="app-error">
      <span><ShieldCheck size={28}/></span>
      <h1>หน้านี้มีปัญหาชั่วคราว</h1>
      <p>ลองโหลดใหม่อีกครั้ง โดยไม่ต้องล้างข้อมูลในเบราว์เซอร์<br/>ระบบไม่ได้ลบประวัติสุขภาพของคุณ</p>
      <button className="button primary" onClick={reset}><RefreshCw size={18}/>ลองอีกครั้ง</button>
      <button className="text-button" onClick={() => location.reload()}>โหลดหน้าใหม่</button>
    </main>
  );
}
