import { parseFoodAnalysis, type FoodAnalysis } from "@/lib/vision";

export type PhotoAnalysisResponse = FoodAnalysis & {
  provider: "gemini" | "openrouter"; model: string; fallbackUsed: boolean; reviewedBy?: string;
};
export class PhotoRequestError extends Error {
  constructor(message: string, public kind: "network" | "timeout" | "response" | "service") { super(message); }
}
// One explicit user action = one request. Never automatically re-upload a photo on failure.
export async function requestPhotoAnalysis(options: {
  image: string; fallbackConsent: boolean; signal: AbortSignal; fetcher: (url: string, init?: RequestInit) => Promise<Response>;
  timeoutMs?: number; online?: () => boolean;
}): Promise<PhotoAnalysisResponse> {
  const online = options.online ?? (() => typeof navigator === "undefined" || navigator.onLine);
  if (!online()) throw new PhotoRequestError("ไม่มีอินเทอร์เน็ต เชื่อมต่อแล้วลองอีกครั้ง รูปยังอยู่", "network");
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), options.timeoutMs ?? 55000);
  const signal = AbortSignal.any([options.signal, deadline.signal]);
  try {
    const response = await options.fetcher("/api/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify({ image: options.image, consent: true, fallbackConsent: options.fallbackConsent }), signal,
    });
    if (response.status === 504 || response.status === 408) throw new PhotoRequestError("รอผลนานเกินไป รูปยังอยู่ กรุณาลองอีกครั้ง", "timeout");
    if (response.status === 413) throw new PhotoRequestError("รูปใหญ่เกินไป ลองใช้รูปที่เล็กลง", "service");
    if (response.status === 401) throw new PhotoRequestError("กรุณาเข้าสู่ระบบใหม่ก่อนวิเคราะห์ รูปยังอยู่", "service");
    if (response.status === 429) throw new PhotoRequestError("เรียกวิเคราะห์เร็วเกินไปหรือโควตาเต็ม รอสักครู่แล้วลองใหม่", "service");
    let data: unknown;
    try { data = await response.json(); }
    catch {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      throw new PhotoRequestError("รับผลวิเคราะห์ไม่สำเร็จ รูปยังอยู่ กรุณาลองอีกครั้ง", "response");
    }
    if (!response.ok) {
      const error = data && typeof data === "object" && "error" in data ? data.error : null;
      throw new PhotoRequestError(typeof error === "string" ? error.slice(0, 500) : "บริการวิเคราะห์ไม่พร้อม กรุณาลองอีกครั้งภายหลัง", "service");
    }
    if (!data || typeof data !== "object" || !("provider" in data) || !["gemini", "openrouter"].includes(String(data.provider))) {
      throw new PhotoRequestError("รับผลวิเคราะห์ไม่ครบ กรุณาลองอีกครั้ง", "response");
    }
    const analysis = parseFoodAnalysis(data);
    const raw = data as Record<string, unknown>;
    return { ...analysis, provider: raw.provider as PhotoAnalysisResponse["provider"],
      model: typeof raw.model === "string" ? raw.model.slice(0, 150) : "",
      fallbackUsed: raw.fallbackUsed === true,
      reviewedBy: typeof raw.reviewedBy === "string" ? raw.reviewedBy.slice(0, 150) : undefined };
  } catch (error) {
    if (options.signal.aborted) throw error; // Closing the dialog/changing the image is not a failure.
    if (deadline.signal.aborted) throw new PhotoRequestError("รอผลนานเกินไป รูปยังอยู่ กรุณาลองอีกครั้ง", "timeout");
    if (error instanceof PhotoRequestError) throw error;
    if (!online() || error instanceof TypeError || (error instanceof Error && /load failed|failed to fetch|networkerror|network request failed/i.test(error.message))) {
      throw new PhotoRequestError("เชื่อมต่อไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง รูปยังอยู่", "network");
    }
    throw new PhotoRequestError(error instanceof Error ? error.message : "วิเคราะห์ไม่สำเร็จ กรุณาลองอีกครั้ง", "response");
  } finally { clearTimeout(timer); }
}
