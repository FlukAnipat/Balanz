import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig, hasSupabaseSettings } from "./config";

// Server-side validation. Never trust the user id, client UI, or an unverified JWT payload.
export async function verifyAccount(request: Request) {
  const config = getPublicSupabaseConfig();
  if (!config) return hasSupabaseSettings()
    ? { required: true, userId: null, error: "การตั้งค่า Supabase ไม่สมบูรณ์ จึงปิดการใช้ AI ชั่วคราว", status: 503 }
    : { required: false, userId: null, error: null, status: 200 };
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return { required: true, userId: null, error: "กรุณาเข้าสู่ระบบก่อนใช้ AI วิเคราะห์ภาพ", status: 401 };
  const supabase = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(8000) }) },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return { required: true, userId: null, error: "เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่", status: 401 };
  return { required: true, userId: data.user.id, error: null, status: 200 };
}
