"use client";

import { useState } from "react";
import { ArrowRight, HardDrive, LoaderCircle, LogIn, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "./auth-provider";
import { accountDisplayName } from "./lib/account";

export function AccountPanel() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="account-panel">
      <div className="account-identity"><span><UserRound size={28}/></span><div><h3>{auth.session ? accountDisplayName(auth.session.user.user_metadata) : "ใช้งานแบบไม่เข้าสู่ระบบ"}</h3><p>{auth.session ? "ยืนยันตัวตนด้วย Supabase Auth" : "ข้อมูลอยู่ในโหมดทดลองของเครื่องนี้"}</p></div></div>
      {auth.session && <div className="account-email"><Mail size={18}/><span>{auth.session.user.email}</span><span className="account-verified"><CheckIcon/>เข้าสู่ระบบแล้ว</span></div>}
      <div className="account-info"><HardDrive size={21}/><div><strong>ข้อมูลสุขภาพยังเก็บในเครื่อง</strong><p>Login ช่วยแยกพื้นที่แต่ละบัญชี แต่เวอร์ชันนี้ยังไม่ซิงก์อาหาร น้ำหนัก หรือจำนวนก้าวข้ามอุปกรณ์ และไม่ย้ายข้อมูลโหมดทดลองเข้าบัญชีเอง</p></div></div>
      <div className="account-info"><ShieldCheck size={21}/><div><strong>อุปกรณ์ที่ใช้ร่วมกับคนอื่น</strong><p>การออกจากระบบไม่ลบประวัติในเครื่อง หากไม่ต้องการเก็บไว้ ให้สำรองและลบข้อมูลจากเมนูความเป็นส่วนตัวก่อนออกจากระบบ ข้อมูลใน localStorage ไม่ได้เข้ารหัส</p></div></div>
      {error && <div className="notice" role="alert">{error}</div>}
      {auth.session ? <button className="button secondary full" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await auth.signOut(); } catch (error) { setError(error instanceof Error ? error.message : "ออกจากระบบไม่สำเร็จ"); } finally { setBusy(false); } }}>{busy ? <LoaderCircle size={18} className="spin"/> : <LogOut size={18}/>}ออกจากระบบในอุปกรณ์นี้</button> : <button className="button primary full" onClick={auth.leaveGuest}><LogIn size={18}/>เข้าสู่ระบบ / สมัครสมาชิก <ArrowRight size={17}/></button>}
      <p className="field-help">การลบข้อมูลสุขภาพในแอปไม่ใช่การลบบัญชี Supabase หากต้องการลบบัญชี ให้ติดต่อผู้ดูแลระบบ</p>
    </div>
  );
}

function CheckIcon() { return <span className="status-dot"/>; }
