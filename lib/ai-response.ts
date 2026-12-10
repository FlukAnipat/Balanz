export class AIResponseError extends Error {}

export function decodeAIResponse(provider: "gemini" | "openrouter", payload: unknown): unknown {
  if (!payload || typeof payload !== "object") throw new AIResponseError("บริการ AI ส่งคำตอบที่อ่านไม่ได้ กรุณาลองวิเคราะห์อีกครั้ง");
  const data = payload as {
    error?: unknown; promptFeedback?: { blockReason?: unknown };
    candidates?: { finishReason?: string; content?: { parts?: { thought?: boolean; text?: unknown }[] } }[];
    choices?: { finish_reason?: string; message?: { content?: unknown; refusal?: unknown } }[];
  };
  if (data.error) throw new AIResponseError("บริการ AI ส่งข้อผิดพลาดแทนผลวิเคราะห์ กรุณาลองภายหลัง");
  const candidate = data.candidates?.[0], choice = data.choices?.[0];
  const reason = provider === "gemini" ? candidate?.finishReason : choice?.finish_reason;
  if (reason === "MAX_TOKENS" || reason === "length") {
    throw new AIResponseError("คำตอบ AI ถูกตัดก่อนวิเคราะห์ครบ กรุณาลองใหม่ด้วยภาพอาหารทีละจาน");
  }
  if ((provider === "gemini" && (data.promptFeedback?.blockReason || (reason && reason !== "STOP"))) ||
    (provider === "openrouter" && (choice?.message?.refusal || (reason && reason !== "stop")))) {
    throw new AIResponseError("ผู้ให้บริการหยุดวิเคราะห์รูปนี้ กรุณาลองภาพอื่นที่เห็นอาหารชัดเจน");
  }
  const output = provider === "gemini"
    ? candidate?.content?.parts?.filter(part => !part.thought).map(part => typeof part.text === "string" ? part.text : "").join("")
    : choice?.message?.content;
  if (typeof output !== "string" || !output.trim()) throw new AIResponseError("AI ไม่ส่งผลวิเคราะห์อาหารกลับมา กรุณาลองอีกครั้ง");
  // Accept only a complete JSON document or one enclosing Markdown fence.
  // Never extract arbitrary fragments, repair truncated JSON or silently drop items.
  const json = output.trim().replace(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i, "$1").trim();
  try { return JSON.parse(json); }
  catch { throw new AIResponseError("คำตอบ AI อ่านไม่ครบหรือไม่ใช่ข้อมูลอาหารที่ถูกต้อง กรุณาลองวิเคราะห์อีกครั้ง"); }
}
