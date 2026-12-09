"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { initialStore } from "@/lib/health";
import { healthReducer, type HealthAction } from "@/lib/health-store";
import { getHealthStorageKey, restoreStore } from "@/lib/storage";

export function useHealthStore(userId?: string) {
  const storageKey = getHealthStorageKey(userId);
  const [store, reduce] = useReducer(healthReducer, initialStore);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const restoreFailed = useRef(false);

  const dispatch = useCallback((action: HealthAction) => {
    // Only an explicit reset can replace data that failed to restore.
    if (action.type === "reset") {
      restoreFailed.current = false;
      setStorageError(false);
    }
    reduce(action);
  }, []);

  useEffect(() => {
    restoreFailed.current = false;
    setStorageError(false);
    try {
      reduce({ type: "hydrate", store: restoreStore(localStorage.getItem(storageKey)) });
    } catch {
      reduce({ type: "hydrate", store: initialStore });
      restoreFailed.current = true; setStorageError(true);
    }
    setLoadedKey(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (loadedKey !== storageKey || restoreFailed.current) return;
    try { localStorage.setItem(storageKey, JSON.stringify(store)); }
    catch { setStorageError(true); }
  }, [store, loadedKey, storageKey, storageError]);

  return { store, dispatch, ready: loadedKey === storageKey, storageError };
}
