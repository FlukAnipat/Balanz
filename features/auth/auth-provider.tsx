"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { getPublicSupabaseIssue } from "@/lib/supabase/config";

type AuthContextValue = {
  client: SupabaseClient | null;
  session: Session | null;
  loading: boolean;
  recovering: boolean;
  guest: boolean;
  authError: string;
  configIssue: string;
  enterGuest: () => void;
  leaveGuest: () => void;
  completeRecovery: () => void;
  signOut: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [guest, setGuest] = useState(false);
  const [authError, setAuthError] = useState("");
  const configIssue = getPublicSupabaseIssue();

  useEffect(() => {
    let mounted = true;
    let revision = 0;
    let supabase: SupabaseClient | null = null;
    try { supabase = getSupabaseBrowser(); }
    catch { setAuthError("การตั้งค่า Supabase ไม่ถูกต้อง กรุณาตรวจ URL และ publishable key"); }
    setClient(supabase);
    if (!supabase) { setLoading(false); return; }
    // The marker is never enough to authorize a password change: a valid session is still required.
    const recoveryLink = new URLSearchParams(location.search).get("auth") === "recovery";
    const callbackError = new URLSearchParams(location.hash.slice(1)).get("error_code");
    if (callbackError) {
      setAuthError("ลิงก์ยืนยันหรือรีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่");
      history.replaceState(null, "", location.pathname);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      revision++;
      setSession(nextSession);
      setLoading(false);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "INITIAL_SESSION" && nextSession && recoveryLink) setRecovering(true);
      if (event === "SIGNED_OUT") { setRecovering(false); setGuest(false); }
      if (nextSession) setGuest(false);
    });
    const startedAt = revision;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted || revision !== startedAt) return;
      if (error) setAuthError("ตรวจสถานะบัญชีไม่ได้ ลองโหลดหน้าใหม่หรือเข้าสู่ระบบอีกครั้ง");
      setSession(data.session);
      if (data.session && recoveryLink) setRecovering(true);
      setLoading(false);
    }).catch(() => { if (mounted) { setAuthError("เชื่อมต่อบริการบัญชีไม่ได้"); setLoading(false); } });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  async function signOut() {
    if (!client) { setGuest(false); return; }
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw new Error("ออกจากระบบไม่สำเร็จ กรุณาตรวจการเชื่อมต่อและลองใหม่");
    history.replaceState(null, "", location.pathname);
    setSession(null); setGuest(false); setRecovering(false);
  }
  return <AuthContext.Provider value={{
    client, session, loading, recovering, guest, authError, configIssue,
    enterGuest: () => setGuest(true), leaveGuest: () => setGuest(false),
    completeRecovery: () => { history.replaceState(null, "", location.pathname); setRecovering(false); }, signOut,
  }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be inside AuthProvider");
  return context;
}
