import { NextRequest, NextResponse } from "next/server";
import { AnalysisError, analyzeFood, availableProviders, readAIConfig } from "@/lib/ai";
import { AIBudget } from "@/lib/ai-budget";
import { verifyAccount } from "@/lib/supabase/verify";
import { hasSupabaseSettings } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const maxDuration = 45;
const headers = { "Cache-Control": "no-store" };
const budget = new AIBudget(Math.min(100, Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 20)));

export async function GET() {
  const config = readAIConfig(process.env);
  const providers = availableProviders(config);
  // "Configured" only, not a health check or a guarantee of provider availability.
  return NextResponse.json({ available: providers.length > 0, providers, primary: providers[0] || null,
    reviewEnabled: providers[0] === "gemini" && Boolean(config.geminiReviewModel && config.geminiReviewModel !== config.geminiModel),
    authRequired: hasSupabaseSettings() }, { headers });
}

export async function POST(request: NextRequest) {
  const error = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers });
  const config = readAIConfig(process.env);
  if (!availableProviders(config).length) return error("ยังไม่ได้เชื่อม AI เลือกเมนูด้วยตัวเองได้ฟรี", 503);
  if (request.headers.get("origin") !== request.nextUrl.origin) return error("ไม่อนุญาตคำขอจากเว็บไซต์อื่น", 403);
  if (Number(request.headers.get("content-length") || 0) > 2_000_000) return error("รูปใหญ่เกินไป กรุณาย่อรูปก่อน", 413);
  try {
    const account = await verifyAccount(request);
    if (account.error) return error(account.error, account.status);
    const reader = request.body?.getReader();
    if (!reader) return error("ไม่พบรูปอาหาร", 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2_000_000) { await reader.cancel(); return error("รูปใหญ่เกินไป", 413); }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || body.consent !== true ||
      typeof body.image !== "string" || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=\r\n]+$/.test(body.image)) {
      return error("ต้องยินยอมส่งรูป และใช้รูป JPEG ที่ถูกต้อง", 400);
    }
    // Check and consume synchronously after validation, so parallel uploads cannot bypass the budget.
    if (!budget.consume()) return error("ถึงโควตาหรือเรียกเร็วเกินไป ลองภายหลังหรือค้นหาอาหารเอง", 429);
    const result = await analyzeFood({ config, image: body.image, fallbackConsent: body.fallbackConsent === true, signal: request.signal });
    return NextResponse.json(result, { headers });
  } catch (e) {
    if (e instanceof AnalysisError) return error(e.message, e.status);
    if (e instanceof SyntaxError) return error("รูปแบบคำขอไม่ถูกต้อง", 400);
    return error("วิเคราะห์ไม่สำเร็จ กรุณาลองใหม่หรือค้นหาอาหารด้วยชื่อ", 502);
  }
}
