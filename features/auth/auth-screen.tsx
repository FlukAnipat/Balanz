"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ChartNoAxesCombined, Check, Eye, EyeOff, Flame, Footprints, KeyRound, Layers, LoaderCircle, LockKeyhole, Mail, Moon, ShieldCheck, Sparkles, Sun, Utensils } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "./auth-provider";
import { authErrorMessage, performAuthAction } from "./lib/actions";

type Mode = "login" | "signup" | "forgot";

export function AuthScreen() {
  const auth = useAuth();
  const { resolvedDark, toggleTheme } = useTheme();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [visible, setVisible] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const recovery = auth.recovering;
  const configured = Boolean(auth.client);

  function changeMode(next: Mode) {
    if (busy) return;
    setMode(next); setPassword(""); setError(""); setMessage(""); setVisible(false);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!auth.client || busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await performAuthAction(auth.client,
        recovery ? { mode: "recovery", password } :
          mode === "signup" ? { mode, email, password, name, agreed } :
            mode === "forgot" ? { mode, email } : { mode, email, password },
        location.origin,
      );
      setMessage(result.message);
      if (mode === "signup" || result.recoveryComplete) setPassword("");
      if (result.recoveryComplete) auth.completeRecovery();
    } catch (error) {
      setError(authErrorMessage(error));
    } finally { setBusy(false); }
  }

  return (
    <div className="auth-page">
      <header className="auth-topbar">
        <a href="/" className="auth-brand"><span><Layers size={21}/></span>balanz<span>.</span></a>
        <div><span className="auth-top-note">YOUR HEALTH, YOUR BALANCE</span><button className="icon-button" aria-label={resolvedDark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"} onClick={toggleTheme}>{resolvedDark ? <Sun size={20}/> : <Moon size={20}/>}</button></div>
      </header>
      <main className="auth-main">
        <section className="auth-story">
          <span className="auth-kicker"><span/>A LITTLE BETTER, EVERY DAY</span>
          <h1>สุขภาพที่ดี<br/>เริ่มที่<span>สมดุลของคุณ.</span></h1>
          <p>รู้ว่าวันนี้กินไปเท่าไหร่ ขยับไปแค่ไหน<br className="desktop-break"/>และค่อย ๆ ไปถึงเป้าหมาย โดยไม่กดดันตัวเอง</p>
          <div className="auth-preview" aria-label="ตัวอย่างหน้าสรุป ไม่ใช่ข้อมูลของผู้ใช้">
            <div className="preview-header"><span><Flame size={17}/>พลังงานวันนี้</span><small>ตัวอย่างหน้าสรุป</small></div>
            <div className="preview-numbers"><strong>1,240 <small>kcal</small></strong><span>จากเป้าตัวอย่าง 1,900</span></div>
            <div className="preview-track"><i/></div>
            <div className="preview-bottom"><span><Check size={14}/>มื้อเที่ยง บันทึกแล้ว</span><span>เหลือ 660 kcal</span></div>
            <span className="preview-float"><Footprints size={21}/><span>ขยับอีกนิด<strong>ทุกก้าวมีความหมาย</strong></span></span>
          </div>
          <div className="auth-benefits"><span><Utensils size={17}/>บันทึกอาหารง่าย</span><span><Sparkles size={17}/>AI ช่วยดูรูป</span><span><ChartNoAxesCombined size={17}/>เห็นความคืบหน้า</span></div>
          <p className="auth-story-foot"><ShieldCheck size={15}/>คุณควบคุมข้อมูลและการส่งรูปให้ AI ได้เสมอ</p>
        </section>
        <section className="auth-card" aria-label="บัญชี Balanz">
          <span className="auth-card-icon">{recovery || mode === "forgot" ? <KeyRound size={24}/> : <LockKeyhole size={24}/>}</span>
          <h2>{recovery ? "ตั้งรหัสผ่านใหม่" : mode === "signup" ? "เริ่มต้นดูแลตัวเอง" : mode === "forgot" ? "ลืมรหัสผ่าน?" : "ยินดีต้อนรับกลับมา"}</h2>
          <p className="auth-card-description">{recovery ? "เลือกรหัสผ่านใหม่ที่ไม่ซ้ำกับบัญชีอื่น" : mode === "signup" ? "สร้างบัญชีของคุณ ฟรี ไม่มีบัตรเครดิต" : mode === "forgot" ? "เราจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลของคุณ" : "เข้าสู่ระบบ แล้วเริ่มสร้างสมดุลในวันนี้"}</p>
          {auth.loading && <p className="field-help" role="status">กำลังตรวจสถานะบัญชี…</p>}
          {!recovery && mode !== "forgot" && <div className="auth-tabs" role="tablist" aria-label="ประเภทบัญชี"><button type="button" role="tab" aria-selected={mode === "login"} onClick={() => changeMode("login")}>เข้าสู่ระบบ</button><button type="button" role="tab" aria-selected={mode === "signup"} onClick={() => changeMode("signup")}>สมัครสมาชิก</button></div>}
          {(!configured && !auth.loading) && <div className="auth-config-note"><ShieldCheck size={18}/><div><strong>ยังไม่ได้เชื่อม Supabase Auth</strong><p>ตั้งค่า URL และ publishable key ก่อนใช้บัญชีจริง หรือทดลองบันทึกในเครื่องก่อนได้</p></div></div>}
          {auth.authError && <div className="notice" role="alert">{auth.authError}</div>}
          <form className="auth-form" onSubmit={submit}>
            {mode === "signup" && !recovery && <label>ชื่อที่ใช้แสดง<input autoComplete="nickname" maxLength={40} required value={name} onChange={event => setName(event.target.value)} placeholder="ชื่อเล่นของคุณ" disabled={busy}/></label>}
            {!recovery && <label>อีเมล<div className="auth-input"><Mail size={18}/><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" disabled={busy}/></div></label>}
            {(recovery || mode !== "forgot") && <label>{recovery ? "รหัสผ่านใหม่" : "รหัสผ่าน"}<div className="auth-input"><LockKeyhole size={18}/><input type={visible ? "text" : "password"} autoComplete={mode === "signup" || recovery ? "new-password" : "current-password"} required minLength={mode === "signup" || recovery ? 8 : 1} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === "signup" || recovery ? "อย่างน้อย 8 ตัวอักษร" : "กรอกรหัสผ่านของคุณ"} disabled={busy}/><button type="button" className="icon-button" aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>}
            {mode === "login" && !recovery && <button className="forgot-link" type="button" onClick={() => changeMode("forgot")}>ลืมรหัสผ่าน?</button>}
            {mode === "signup" && !recovery && <label className="checkbox-label"><input type="checkbox" required checked={agreed} onChange={event => setAgreed(event.target.checked)}/><span>รับทราบว่าอีเมลใช้สำหรับบัญชี ส่วนข้อมูลอาหารและสุขภาพในเวอร์ชันนี้ยังเก็บในเบราว์เซอร์ ไม่ได้ซิงก์ขึ้นคลาวด์</span></label>}
            {error && <div className="notice" role="alert">{error}</div>}
            {message && <div className="auth-success" role="status"><Check size={18}/><span>{message}</span></div>}
            <button className="button primary full auth-submit" type="submit" disabled={!configured || busy || auth.loading}>{busy ? <LoaderCircle size={19} className="spin"/> : <ArrowRight size={18}/>} {busy ? "กำลังดำเนินการ…" : recovery ? "บันทึกรหัสผ่านใหม่" : mode === "signup" ? "สร้างบัญชีฟรี" : mode === "forgot" ? "ส่งลิงก์ตั้งรหัสผ่านใหม่" : "เข้าสู่ระบบ"}</button>
          </form>
          {!recovery && mode === "forgot" && <button className="auth-back" onClick={() => changeMode("login")}><ArrowLeft size={16}/>กลับไปเข้าสู่ระบบ</button>}
          {!recovery && <><div className="auth-or"><span/>หรือเริ่มต้นแบบง่าย ๆ<span/></div><button className="button secondary full guest-button" onClick={auth.enterGuest} disabled={busy || auth.loading}>ลองใช้โดยไม่เข้าสู่ระบบ <ArrowRight size={17}/></button><p className="auth-local-note">โหมดทดลองเก็บข้อมูลในเครื่องนี้เท่านั้น<br/>ไม่มีการย้ายข้อมูลเข้าบัญชีโดยอัตโนมัติ</p></>}
          {recovery && <button className="auth-back" onClick={() => { void auth.signOut().catch(() => setError("ออกจากระบบไม่ได้ กรุณาลองใหม่")); }}>ยกเลิกและออกจากระบบ</button>}
        </section>
      </main>
      <footer className="auth-footer"><span>© Balanz · สร้างสมดุล ไม่ใช่ความสมบูรณ์แบบ</span><span>ไม่ใช่คำแนะนำทางการแพทย์</span></footer>
    </div>
  );
}
