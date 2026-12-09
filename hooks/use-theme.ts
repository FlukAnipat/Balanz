"use client";

import { useEffect, useState } from "react";
import type { Theme } from "@/features/balanz/types";
import { THEME_STORAGE_KEY } from "@/lib/storage";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("system");
  const [resolvedDark, setResolvedDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") setTheme(saved);
    } catch { /* The selected theme still works if storage is blocked. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = resolved;
      setResolvedDark(resolved === "dark");
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "dark" ? "#10121c" : "#f6f7fb");
    };
    apply();
    try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch { /* Optional persistence. */ }
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, ready]);

  return { theme, setTheme, resolvedDark, toggleTheme: () => setTheme(resolvedDark ? "light" : "dark") };
}
