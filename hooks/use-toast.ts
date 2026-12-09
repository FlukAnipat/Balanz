"use client";

import { useEffect, useState } from "react";

export function useToast() {
  const [toast, notify] = useState("");
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  return { toast, notify };
}
