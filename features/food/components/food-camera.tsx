"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Check, ChevronRight, ImagePlus, LoaderCircle, Search, ShieldCheck, Sparkles } from "lucide-react";
import type { FoodAnalysis } from "@/lib/vision";
import { PhotoReview } from "./photo-review";
import type { ConfirmedPhotoFood } from "../lib/photo-review";
import { authenticatedFetch } from "@/lib/supabase/browser";
import { useAuth } from "@/features/auth/auth-provider";
import { Details } from "@/components/ui/details";
import { cameraErrorTitle } from "../lib/camera-copy";
import { requestPhotoAnalysis } from "../lib/analysis-request";

type Provider = "gemini" | "openrouter";
const names = { gemini: "Google Gemini", openrouter: "OpenRouter และผู้ให้บริการโมเดลที่เลือก" };

export function FoodCamera({ initialMeal, formatKcal, onConfirm, onManual }: {
  initialMeal: string;
  formatKcal: (n: number) => string;
  onConfirm: (items: ConfirmedPhotoFood[], meal: string) => void;
  onManual: () => void;
}) {
  const { session } = useAuth();
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [reviewEnabled, setReviewEnabled] = useState(false);
  const [configError, setConfigError] = useState(false);
  const [configAttempt, setConfigAttempt] = useState(0);
  const [photo, setPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [fallbackConsent, setFallbackConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ provider: Provider; model: string; fallbackUsed: boolean; reviewedBy?: string } | null>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const version = useRef(0);
  const submitting = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setConfigError(false);
    const timer = setTimeout(() => controller.abort(), 12000);
    let disposed = false;
    fetch("/api/analyze", { signal: controller.signal, cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("Unavailable"); return r.json(); })
      .then(data => {
        if (disposed) return;
        setProviders(Array.isArray(data.providers) ? data.providers.filter((p: unknown) => p === "gemini" || p === "openrouter") : []);
        setAuthRequired(data.authRequired === true);
        setReviewEnabled(data.reviewEnabled === true);
      })
      .catch(() => { if (!disposed) { setConfigError(true); setProviders(null); } })
      .finally(() => clearTimeout(timer));
    return () => { disposed = true; clearTimeout(timer); controller.abort(); request.current?.abort(); version.current++; };
  }, [configAttempt]);

  async function choosePhoto(file?: File) {
    if (!file) return;
    const current = ++version.current;
    request.current?.abort(); submitting.current = false; setBusy(false); setError(""); setAnalysis(null); setResult(null);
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
    if (!photo || !consent || submitting.current || busy || !providers?.length) return;
    submitting.current = true;
    const current = version.current;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setAnalysis(null); setError(""); setResult(null);
    try {
      const data = await requestPhotoAnalysis({ image: photo, fallbackConsent, signal: controller.signal, fetcher: authenticatedFetch });
      if (current !== version.current) return;
      setAnalysis(data); setResult({ provider: data.provider, model: String(data.model || ""), fallbackUsed: data.fallbackUsed === true,
        reviewedBy: typeof data.reviewedBy === "string" ? data.reviewedBy.slice(0, 150) : undefined });
    } catch (e) {
      if (!controller.signal.aborted && current === version.current) setError(e instanceof Error ? e.message : "วิเคราะห์ไม่สำเร็จ");
    } finally { if (current === version.current && request.current === controller) { submitting.current = false; setBusy(false); request.current = null; } }
  }
  const primary = providers?.[0];
  return <div className="camera-flow">
    <div className="camera-steps" aria-label="ขั้นตอนบันทึกรูป">
      {["ถ่ายอาหาร", "ตรวจทั้งจาน", "ยืนยันบันทึก"].map((label, i) => <span className={(i === 0 && !analysis) || (i === 1 && analysis) ? "current" : ""} key={label}><b>{i + 1}</b>{label}{i < 2 && <ChevronRight size={13}/>}</span>)}
    </div>
    <input ref={captureInput} type="file" accept="image/*" capture="environment" hidden onChange={e => { void choosePhoto(e.target.files?.[0]); e.target.value = ""; }}/>
    <input ref={libraryInput} type="file" accept="image/*" hidden onChange={e => { void choosePhoto(e.target.files?.[0]); e.target.value = ""; }}/>
    <button className={`photo-picker ${photo ? "has-photo" : ""} ${analysis ? "has-result" : ""}`} disabled={photoBusy} onClick={() => captureInput.current?.click()}>
      {photo ? <><img src={photo} alt="รูปอาหารที่เลือก"/><span className="photo-change"><Camera size={15}/>ถ่ายใหม่</span></> : photoBusy ? <><LoaderCircle size={32} className="spin"/><span>กำลังเตรียมรูป…</span></> : <><span className="photo-camera-icon"><Camera size={34}/></span><strong>มื้อนี้ ทานอะไร?</strong><span>ถ่ายจากมุมเฉียงบน ให้เห็นอาหารทั้งจาน</span><span className="photo-cta">เปิดกล้องถ่ายอาหาร <ChevronRight size={15}/></span></>}
    </button>
    {!analysis && <button className="button secondary full library-button" onClick={() => libraryInput.current?.click()}><ImagePlus size={18}/>เลือกรูปจากคลังภาพ</button>}
    {!analysis && !primary && !configError && <p className="field-help" role="status">{providers === null ? "กำลังเตรียมการวิเคราะห์…" : "ยังไม่ได้เปิดใช้ AI · บันทึกอาหารเองได้"}</p>}
    {configError && <div className="notice" role="alert">เชื่อมต่อบริการวิเคราะห์ไม่ได้<button className="text-button" onClick={() => setConfigAttempt(value => value + 1)}>ลองเชื่อมต่อใหม่</button></div>}
    {authRequired && !session && <div className="info-box">เข้าสู่ระบบก่อนวิเคราะห์รูป หรือบันทึกอาหารเองได้เลย</div>}
    {primary && !analysis && <div className="consent-panel">
      <label className="checkbox-label"><input type="checkbox" checked={consent} disabled={busy} onChange={e => setConsent(e.target.checked)}/><span>ยินยอมส่งรูปนี้ให้ <strong>{names[primary]}</strong> เพื่อวิเคราะห์อาหาร</span></label>
      {providers!.length > 1 && <label className="checkbox-label fallback-consent"><input type="checkbox" checked={fallbackConsent} disabled={busy} onChange={e => setFallbackConsent(e.target.checked)}/><span>อนุญาตให้ใช้ <strong>OpenRouter</strong> สำรอง หาก Gemini ไม่พร้อม</span></label>}
      <Details title="การใช้รูปภาพ">
        <p>หลีกเลี่ยงรูปที่มีใบหน้าหรือข้อมูลส่วนตัว ผู้ให้บริการอาจใช้รูปเพื่อปรับปรุงบริการตามนโยบายของตน Balanz ไม่เก็บรูปและไม่ส่งประวัติสุขภาพไปด้วย</p>
        {reviewEnabled && <p>รูปอาจถูกวิเคราะห์ด้วย Gemini 2 รุ่นเพื่อช่วยตรวจทาน ใช้เวลาเพิ่มและยังอาจคลาดเคลื่อนได้</p>}
        <p>ใช้ OpenRouter เฉพาะเมื่อคุณอนุญาตแยกต่างหาก</p>
      </Details>
      <button className="button primary full" disabled={!photo || !consent || busy || photoBusy || (authRequired && !session)} onClick={analyze}>{busy ? <LoaderCircle size={19} className="spin"/> : <Sparkles size={19}/>} {busy ? "กำลังวิเคราะห์อาหาร…" : "วิเคราะห์รูปอาหาร"}</button>
    </div>}
    {busy && <p role="status" className="field-help">รอสักครู่ กำลังตรวจอาหารในรูป…</p>}
    {error && <div className="notice" role="alert">{cameraErrorTitle(error)}{cameraErrorTitle(error) !== error && <Details title="รายละเอียดข้อผิดพลาด"><p>{error}</p></Details>}</div>}
    {analysis && <div className="suggestions">
      <div className="result-heading"><span className="result-icon"><Check size={19}/></span><div><h3>ตรวจอาหารที่พบ</h3><p>ตรวจรายการ แล้วกดยืนยันบันทึก</p></div></div>
      {result && <Details title="ข้อมูลบริการ"><p>{result.provider === "gemini" ? "Gemini" : "OpenRouter"} · {result.model}{result.fallbackUsed ? " · บริการสำรอง" : ""}</p>{result.reviewedBy && <p>ตรวจทานซ้ำด้วย {result.reviewedBy}</p>}</Details>}
      <PhotoReview analysis={analysis} initialMeal={initialMeal} formatKcal={formatKcal} onConfirm={onConfirm}/>
    </div>}
    <button className="button secondary full" onClick={onManual}><Search size={18}/>ค้นหาเมนูด้วยตัวเอง</button>
    <p className="camera-privacy"><ShieldCheck size={15}/>Balanz ไม่เก็บรูปของคุณ</p>
  </div>;
}
