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
      <div className="account-identity"><span><UserRound size={28}/></span><div><h3>{auth.session ? accountDisplayName(auth.session.user.user_metadata) : "ใช้งานแบบไม่เข้าสู่ระบบ"}</h3><p>{auth.session ? "คุณเข้าสู่ระบบแล้ว" : "บันทึกได้เลย ข้อมูลจะอยู่ในเครื่องนี้"}</p></div></div>
      {auth.session && <div className="account-email"><Mail size={18}/><span>{auth.session.user.email}</span><span className="account-verified"><CheckIcon/>เข้าสู่ระบบแล้ว</span></div>}
      <div className="account-info"><HardDrive size={21}/><div><strong>ข้อมูลสุขภาพยังเก็บในเครื่อง</strong><p>แต่ละบัญชีมีบันทึกแยกกัน แต่ตอนนี้ยังเปิดประวัติจากเครื่องอื่นไม่ได้ และข้อมูลที่บันทึกก่อนสมัครจะไม่ย้ายเข้าบัญชีเอง</p></div></div>
      <div className="account-info"><ShieldCheck size={21}/><div><strong>ถ้าใช้เครื่องร่วมกับคนอื่น</strong><p>ออกจากระบบแล้วประวัติยังอยู่ ถ้าไม่อยากเก็บไว้ ให้ดาวน์โหลดข้อมูลสำรองแล้วลบผ่านเมนูความเป็นส่วนตัว คนที่เข้าถึงข้อมูลเบราว์เซอร์ได้อาจยังอ่านประวัตินี้ได้</p></div></div>
      {error && <div className="notice" role="alert">{error}</div>}
      {auth.session ? <button className="button secondary full" disabled={busy} onClick={async () => { setBusy(true); setError(""); try { await auth.signOut(); } catch (error) { setError(error instanceof Error ? error.message : "ออกจากระบบไม่สำเร็จ"); } finally { setBusy(false); } }}>{busy ? <LoaderCircle size={18} className="spin"/> : <LogOut size={18}/>}ออกจากระบบในอุปกรณ์นี้</button> : <button className="button primary full" onClick={auth.leaveGuest}><LogIn size={18}/>เข้าสู่ระบบ / สมัครสมาชิก <ArrowRight size={17}/></button>}
      <p className="field-help">ลบประวัติแล้วบัญชียังอยู่ หากต้องการลบบัญชีด้วย ให้ติดต่อผู้ดูแลแอป</p>
    </div>
  );
}

function CheckIcon() { return <span className="status-dot"/>; }
