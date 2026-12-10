// Classify provider errors without ever returning raw messages, keys or request data.
export async function providerRejection(response: Response, provider: "gemini" | "openrouter"): Promise<string> {
  let message = "";
  try {
    const data = await response.json();
    if (typeof data?.error?.message === "string") message = data.error.message.toLowerCase();
  } catch { /* A proxy may return HTML instead of JSON. */ }
  const name = provider === "gemini" ? "Gemini" : "OpenRouter";
  const status = response.status;
  if (status === 400 && /schema|constraint|too many states|response.?format|response.?json/.test(message)) {
    return `${name} ไม่รองรับรูปแบบคำตอบที่ส่งไป (HTTP 400) กรุณาอัปเดตโค้ดหรือแจ้งผู้ดูแล ไม่จำเป็นต้องเปลี่ยน API key`;
  }
  if (status === 401 || /api.?key.*(invalid|not valid|expired)|api_key_invalid/.test(message)) {
    return `${name} ไม่ยอมรับ API key (HTTP ${status}) ให้ผู้ดูแลตรวจ key ฝั่งเซิร์ฟเวอร์ โดยไม่ส่ง key ผ่านแชต`;
  }
  if (status === 403) return `${name} ปฏิเสธสิทธิ์ใช้งาน (HTTP 403) ให้ผู้ดูแลตรวจสิทธิ์โครงการ ภูมิภาค และข้อจำกัด API key`;
  if (status === 404) return `${name} ไม่พบโมเดลหรือ endpoint ที่ตั้งไว้ (HTTP 404) ให้ผู้ดูแลตรวจ model ID และรุ่น API`;
  if (status === 400 && /image|mime|media|inline_data/.test(message)) return `${name} ไม่รองรับรูปภาพหรือรูปแบบภาพในคำขอนี้ (HTTP 400)`;
  return `${name} ไม่รับคำขอวิเคราะห์ (HTTP ${status}) ให้ผู้ดูแลตรวจการตั้งค่าโมเดลและรูปแบบคำขอ`;
}
