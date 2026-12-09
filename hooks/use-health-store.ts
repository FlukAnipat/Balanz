"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { initialStore } from "@/lib/health";
import { healthReducer, type HealthAction } from "@/lib/health-store";
import { HEALTH_STORAGE_KEY, restoreStore } from "@/lib/storage";

export function useHealthStore() {
  const [store, reduce] = useReducer(healthReducer, initialStore);
  const [ready, setReady] = useState(false);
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
    try {
      reduce({ type: "hydrate", store: restoreStore(localStorage.getItem(HEALTH_STORAGE_KEY)) });
    } catch { restoreFailed.current = true; setStorageError(true); }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || restoreFailed.current) return;
    try { localStorage.setItem(HEALTH_STORAGE_KEY, JSON.stringify(store)); }
    catch { setStorageError(true); }
  }, [store, ready, storageError]);

  return { store, dispatch, ready, storageError };
}
