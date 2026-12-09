"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "./config";

let client: SupabaseClient | null = null;
export function getSupabaseBrowser() {
  const config = getPublicSupabaseConfig();
  if (!config) return null;
  if (!client) client = createClient(config.url, config.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    global: { fetch: (input, init) => fetch(input, {
      ...init,
      signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
    }) },
  });
  return client;
}

export async function authenticatedFetch(url: string, options?: RequestInit) {
  const supabase = getSupabaseBrowser();
  const headers = new Headers(options?.headers);
  if (supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error("อ่านสถานะบัญชีไม่ได้ กรุณาเข้าสู่ระบบใหม่");
    if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }
  return fetch(url, { ...options, headers });
}
