import type { SupabaseClient } from "@supabase/supabase-js";

type AuthRequest =
  | { mode: "login"; email: string; password: string }
  | { mode: "signup"; email: string; password: string; name: string; agreed: boolean }
  | { mode: "forgot"; email: string }
  | { mode: "recovery"; password: string };

export async function performAuthAction(client: SupabaseClient, request: AuthRequest, origin: string) {
  if ((request.mode === "signup" || request.mode === "recovery") && (request.password.length < 8 || request.password.length > 128)) {
    throw { code: "weak_password" };
  }
  if (request.mode === "recovery") {
    const { error } = await client.auth.updateUser({ password: request.password });
    if (error) throw error;
    return { recoveryComplete: true, message: "" };
  }
  const email = request.email.trim();
  if (request.mode === "login") {
    const { error } = await client.auth.signInWithPassword({ email, password: request.password });
    if (error) throw error;
    return { recoveryComplete: false, message: "" };
  }
  if (request.mode === "signup") {
    if (!request.agreed || !request.name.trim()) throw new Error("Name and privacy notice must be provided");
    const { data, error } = await client.auth.signUp({
      email, password: request.password,
      options: { emailRedirectTo: `${origin}/`, data: { display_name: request.name.trim(), privacy_notice_version: "2026-12" } },
    });
    if (error) throw error;
    return {
      recoveryComplete: false,
      message: data.session ? "" : "หากอีเมลนี้สามารถสมัครได้ ระบบจะส่งลิงก์ยืนยันให้ กรุณาตรวจกล่องข้อความและสแปม",
    };
  }
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/?auth=recovery` });
  if (error) throw error;
  return { recoveryComplete: false, message: "หากมีบัญชีนี้อยู่ ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้ กรุณาตรวจอีเมล" };
}

export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "invalid_credentials") return "อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง";
  if (code === "email_not_confirmed") return "กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ โดยเปิดลิงก์จากอีเมลสมัครสมาชิก";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "ทำรายการบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่";
  if (code === "weak_password" || code === "same_password") return "กรุณาใช้รหัสผ่านใหม่ที่รัดกุมและผ่านนโยบายของระบบ";
  return "ทำรายการไม่สำเร็จ กรุณาตรวจข้อมูล การเชื่อมต่อ และการตั้งค่า Supabase";
}
