"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, ChevronRight, ImagePlus, LoaderCircle, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import { foods } from "@/lib/health";
import { parseSuggestions, type FoodSuggestion } from "@/lib/vision";
import { MEALS } from "@/features/balanz/constants";
import { authenticatedFetch } from "@/lib/supabase/browser";
import { useAuth } from "@/features/auth/auth-provider";

type Provider = "gemini" | "openrouter";
const names = { gemini: "Google Gemini", openrouter: "OpenRouter และผู้ให้บริการโมเดลที่เลือก" };

export function FoodCamera({ initialMeal, formatKcal, onConfirm, onManual }: {
  initialMeal: string;
  formatKcal: (n: number) => string;
  onConfirm: (items: FoodSuggestion[], meal: string) => void;
  onManual: () => void;
}) {
  const { session } = useAuth();
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [photo, setPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [fallbackConsent, setFallbackConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<FoodSuggestion[]>([]);
  const [meal, setMeal] = useState(initialMeal);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ provider: Provider; model: string; fallbackUsed: boolean } | null>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const version = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/analyze", { signal: controller.signal, cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("Unavailable"); return r.json(); })
      .then(data => {
        setProviders(Array.isArray(data.providers) ? data.providers.filter((p: unknown) => p === "gemini" || p === "openrouter") : []);
        setAuthRequired(data.authRequired === true);
      })
      .catch(() => { if (!controller.signal.aborted) setProviders([]); });
    return () => { controller.abort(); request.current?.abort(); version.current++; };
  }, []);

  async function choosePhoto(file?: File) {
    if (!file) return;
    const current = ++version.current;
    request.current?.abort(); setBusy(false); setError(""); setItems([]); setResult(null);
    setPhoto(""); setConsent(false); setFallbackConsent(false);
    if (!file.type.startsWith("image/")) { setError("กรุณาเลือกไฟล์รูปภาพ"); return; }
    if (file.size > 20 * 1024 * 1024) { setError("เลือกรูปขนาดไม่เกิน 20 MB"); return; }
    setPhotoBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      if (current === version.current) setPhoto(canvas.toDataURL("image/jpeg", .8));
    } catch { if (current === version.current) setError("อ่านรูปไม่ได้ ลองใช้ JPG หรือ PNG"); }
    finally { if (current === version.current) setPhotoBusy(false); }
  }
  async function analyze() {
    if (!photo || !consent || busy || !providers?.length) return;
    const current = version.current;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setItems([]); setError(""); setResult(null);
    try {
      const response = await authenticatedFetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photo, consent: true, fallbackConsent }), signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "วิเคราะห์ไม่สำเร็จ");
      if (current !== version.current) return;
      const parsed = parseSuggestions(data);
      if (!["gemini", "openrouter"].includes(data.provider)) throw new Error("ไม่พบแหล่งที่มาของผลวิเคราะห์");
      setItems(parsed); setResult({ provider: data.provider, model: String(data.model || ""), fallbackUsed: data.fallbackUsed === true });
    } catch (e) {
      if (!controller.signal.aborted && current === version.current) setError(e instanceof Error ? e.message : "วิเคราะห์ไม่สำเร็จ");
    } finally { if (current === version.current) setBusy(false); }
  }
  const primary = providers?.[0];
  return <div className="camera-flow">
    <div className="camera-steps" aria-label="ขั้นตอนบันทึกรูป">
      {["ถ่ายอาหาร", "ตรวจปริมาณ", "ยืนยันบันทึก"].map((label, i) => <span className={(i === 0 && !items.length) || (i === 1 && items.length) ? "current" : ""} key={label}><b>{i + 1}</b>{label}{i < 2 && <ChevronRight size={13}/>}</span>)}
    </div>
    <input ref={captureInput} type="file" accept="image/*" capture="environment" hidden onChange={e => { void choosePhoto(e.target.files?.[0]); e.target.value = ""; }}/>
    <input ref={libraryInput} type="file" accept="image/*" hidden onChange={e => { void choosePhoto(e.target.files?.[0]); e.target.value = ""; }}/>
    <button className={`photo-picker ${photo ? "has-photo" : ""}`} disabled={photoBusy} onClick={() => captureInput.current?.click()}>
      {photo ? <><img src={photo} alt="รูปอาหารที่เลือก"/><span className="photo-change"><Camera size={15}/>ถ่ายใหม่</span></> : photoBusy ? <><LoaderCircle size={32} className="spin"/><span>กำลังเตรียมรูป…</span></> : <><span className="photo-camera-icon"><Camera size={34}/></span><strong>มื้อนี้ ทานอะไร?</strong><span>ถ่ายจากมุมเฉียงบน ให้เห็นอาหารทั้งจาน</span><span className="photo-cta">เปิดกล้องถ่ายอาหาร <ChevronRight size={15}/></span></>}
    </button>
    <button className="button secondary full library-button" onClick={() => libraryInput.current?.click()}><ImagePlus size={18}/>เลือกรูปจากคลังภาพ</button>
    <div className="ai-provider-status"><Sparkles size={17}/><div><strong>{providers === null ? "กำลังตรวจการตั้งค่า AI…" : primary ? `${primary === "gemini" ? "Gemini" : "OpenRouter ฟรี"} เป็นตัวหลัก` : "ยังไม่ได้เปิดใช้ AI"}</strong><p>{primary ? "ตั้งค่าไว้แล้ว · จะตรวจการใช้งานจริงเมื่อกดวิเคราะห์" : "ยังค้นหาเมนูและบันทึกอาหารด้วยตัวเองได้ฟรี"}</p></div>{primary && <span className="provider-tag">AI VISION</span>}</div>
    {authRequired && !session && <div className="info-box">เว็บไซต์นี้เปิดใช้ระบบบัญชี กรุณาเข้าสู่ระบบจากเมนู “บัญชี” ก่อนวิเคราะห์ด้วย AI โหมดทดลองยังบันทึกอาหารด้วยมือได้</div>}
    {primary && <div className="consent-panel">
      <label className="checkbox-label"><input type="checkbox" checked={consent} disabled={busy} onChange={e => setConsent(e.target.checked)}/><span>ยินยอมส่งรูปนี้ให้ <strong>{names[primary]}</strong> เพื่อวิเคราะห์อาหาร</span></label>
      {providers!.length > 1 && <label className="checkbox-label fallback-consent"><input type="checkbox" checked={fallbackConsent} disabled={busy} onChange={e => setFallbackConsent(e.target.checked)}/><span>อนุญาตให้ส่งรูปไป <strong>OpenRouter โมเดลฟรี</strong> หาก Gemini โควตาเต็มหรือไม่พร้อม <small>ไม่เลือก = ใช้ Gemini เท่านั้น</small></span></label>}
      <p className="field-help">Free tier อาจใช้รูปเพื่อปรับปรุงบริการ โปรดตรวจนโยบายผู้ให้บริการ หลีกเลี่ยงใบหน้า ฉลากที่มีชื่อ และข้อมูลส่วนตัว ระบบไม่ส่งโปรไฟล์สุขภาพไปพร้อมรูป</p>
      <button className="button primary full" disabled={!photo || !consent || busy || photoBusy || (authRequired && !session)} onClick={analyze}>{busy ? <LoaderCircle size={19} className="spin"/> : <Sparkles size={19}/>} {busy ? "กำลังวิเคราะห์อาหาร…" : "วิเคราะห์รูปอาหาร"}</button>
    </div>}
    {busy && <p role="status" className="field-help">อาจใช้เวลาประมาณ 20–40 วินาที กำลังรอผลจากผู้ให้บริการ</p>}
    {error && <div className="notice" role="alert">{error}<p>ยังไม่บันทึกอาหาร คุณสามารถลองใหม่หรือค้นหาเมนูเองได้</p></div>}
    {items.length > 0 && <div className="suggestions">
      <div className="result-heading"><span className="result-icon"><Check size={19}/></span><div><h3>ตรวจอาหารที่พบ</h3><p>ยังไม่บันทึก จนกว่าคุณจะยืนยัน</p></div></div>
      {result && <div className="result-source">วิเคราะห์โดย {result.provider === "gemini" ? "Gemini" : "OpenRouter"}{result.fallbackUsed ? " · ใช้บริการสำรอง" : ""}<small>โมเดล: {result.model}</small></div>}
      <div className="info-box">ปริมาณจากรูปอาจคลาดเคลื่อน 20–30% หรือมากกว่า ตรวจจำนวนเสิร์ฟเองด้วย น้ำมัน น้ำจิ้ม และสิ่งที่มองไม่เห็นอาจทำให้ค่าจริงต่างออกไป</div>
      {items.map((item, i) => <div className="suggestion" key={i}>
        <div className="suggestion-heading"><strong>{item.name}</strong><span>ความมั่นใจ: {{ low: "ต่ำ", medium: "ปานกลาง", high: "สูง" }[item.confidence]}</span><button className="icon-button" aria-label={`ลบผล ${item.name}`} onClick={() => setItems(v => v.filter((_, n) => n !== i))}><X size={16}/></button></div>
        <div className="form-row"><label>เมนูที่ใช้คำนวณ<select value={item.foodId} onChange={e => setItems(v => v.map((x, n) => n === i ? { ...x, foodId: +e.target.value } : x))}><option value={0}>ยังจับคู่ไม่ได้ · เลือกเมนูเอง</option>{foods.map(f => <option value={f.id} key={f.id}>{f.name}</option>)}</select></label><label>เสิร์ฟ<input type="number" min=".25" max="5" step=".25" value={item.servings || ""} onChange={e => setItems(v => v.map((x, n) => n === i ? { ...x, servings: +e.target.value } : x))}/></label></div>
        <p className="field-help">≈ {item.foodId ? formatKcal((foods.find(f => f.id === item.foodId)?.kcal || 0) * item.servings) : "—"} kcal · คำนวณจากฐานอาหารเริ่มต้นที่ยังไม่ผ่านการตรวจสอบ</p>
      </div>)}
      <label>บันทึกในมื้อ<select value={meal} onChange={e => setMeal(e.target.value)}>{MEALS.map(m => <option key={m}>{m}</option>)}</select></label>
      <button className="button primary full" disabled={items.some(s => !s.foodId || !Number.isFinite(s.servings) || s.servings < .25 || s.servings > 5)} onClick={() => onConfirm(items, meal)}><Check size={18}/>ยืนยันบันทึก {items.length} รายการ</button>
    </div>}
    <button className="button secondary full" onClick={onManual}><Search size={18}/>ค้นหาเมนูด้วยตัวเอง</button>
    <p className="camera-privacy"><ShieldCheck size={15}/>Balanz ไม่บันทึกรูปไว้ · ไม่สลับไปโมเดลเสียเงิน</p>
  </div>;
}
