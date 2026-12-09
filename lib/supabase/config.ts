export type SupabaseConfig = { url: string; key: string };

export function parseSupabaseConfig(url?: string, key?: string): SupabaseConfig | null {
  if (!url?.trim() || !key?.trim()) return null;
  key = key.trim();
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname))) return null;
    if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/") return null;
    // Only Supabase publishable / legacy anon keys belong in the browser.
    if (key.startsWith("sb_secret_")) return null;
    if (key.startsWith("eyJ")) {
      const payload = JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.role !== "anon") return null;
    } else if (!key.startsWith("sb_publishable_")) return null;
    return { url: parsed.origin, key: key.trim() };
  } catch { return null; }
}

export function getPublicSupabaseConfig() {
  return parseSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function hasSupabaseSettings() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

// Safe diagnostic text only. Never include the actual URL/key or decoded JWT in UI/logs.
export function supabaseConfigIssue(url?: string, key?: string) {
  if (!url?.trim() && !key?.trim()) return "ยังไม่มี NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ใน deployment นี้";
  if (!url?.trim()) return "ยังไม่มี NEXT_PUBLIC_SUPABASE_URL กรุณาใช้ Project URL จาก Supabase";
  if (!key?.trim()) return "ยังไม่มี publishable key ใส่ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY หรือ legacy anon key";
  if (!parseSupabaseConfig(url, key)) return "รูปแบบ Supabase URL หรือ key ไม่ถูกต้อง ใช้ Project URL แบบ https://PROJECT.supabase.co และ publishable / anon key เท่านั้น ห้ามใช้ secret หรือ service_role";
  return "";
}

export function getPublicSupabaseIssue() {
  return supabaseConfigIssue(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
