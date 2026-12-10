"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { initialStore, type Store } from "@/lib/health";
import { healthReducer, type HealthAction } from "@/lib/health-store";
import { getHealthStorageKey, restoreStore } from "@/lib/storage";
import { applyPending, commitHealthAction, type PendingHealthAction } from "@/lib/health-cloud";
import { healthTransport } from "@/lib/supabase/health";

type SyncStatus = "guest" | "loading" | "syncing" | "saved" | "offline" | "error";
type LocalEnvelope = { version: 1; store: Store; baseline: Store; pending: PendingHealthAction[] };
type Active = { key: string; userId?: string; envelope: LocalEnvelope; failed: boolean; running: boolean; cancelled: boolean };

export function useHealthStore(userId?: string) {
  const storageKey = getHealthStorageKey(userId);
  const [store, setStore] = useState(initialStore);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(userId ? "loading" : "guest");
  const active = useRef<Active | null>(null);
  const run = useRef<(state: Active) => Promise<void>>(async () => {});

  function persist(state: Active) {
    try {
      if (state.userId) localStorage.setItem(`${state.key}:cloud-v1`, JSON.stringify(state.envelope));
      else localStorage.setItem(state.key, JSON.stringify(state.envelope.store));
      return true;
    } catch { if (!state.cancelled) setStorageError(true); return false; }
  }

  run.current = async state => {
    if (state.cancelled || state.failed || state.running || !state.userId) return;
    if (!navigator.onLine) { setSyncStatus("offline"); return; }
    state.running = true;
    let succeeded = false;
    setSyncStatus("syncing");
    try {
      const transport = healthTransport(state.userId);
      // Initialize only an empty remote account; an existing cloud record always wins.
      const remote = await transport.load();
      if (state.cancelled) return;
      if (!remote) {
        // Stable initialization id across reloads, kept separately from queued edits.
        const initKey = `${state.key}:cloud-init-id`;
        let initId = localStorage.getItem(initKey);
        if (!initId) { initId = crypto.randomUUID(); localStorage.setItem(initKey, initId); }
        await transport.save(0, initId, state.envelope.baseline);
      }
      while (!state.cancelled && state.envelope.pending.length) {
        const item = state.envelope.pending[0];
        await commitHealthAction(transport, item, state.envelope.baseline);
        if (state.cancelled) return;
        state.envelope.pending = state.envelope.pending.filter(value => value.id !== item.id);
        // An interrupted acknowledgement may replay; database receipts make it harmless.
        if (!persist(state)) throw new Error("Local persistence unavailable");
      }
      if (state.cancelled) return;
      const latest = await transport.load();
      if (state.cancelled || !latest) return;
      state.envelope.baseline = latest.store;
      state.envelope.store = applyPending(latest.store, state.envelope.pending);
      setStore(state.envelope.store);
      if (!persist(state)) throw new Error("Local persistence unavailable");
      setSyncStatus(state.envelope.pending.length ? "syncing" : "saved");
      succeeded = true;
    } catch {
      if (!state.cancelled) setSyncStatus(navigator.onLine ? "error" : "offline");
    } finally {
      state.running = false;
      if (succeeded && !state.cancelled && state.envelope.pending.length) void run.current(state);
    }
  };

  const dispatch = useCallback((action: HealthAction) => {
    const state = active.current;
    // Prevent writes during account changes and never upload unvalidated hydrated data.
    if (!state || state.cancelled || state.key !== storageKey || action.type === "hydrate") return;
    if (state.failed && action.type !== "reset") return;
    const next = healthReducer(state.envelope.store, action);
    const previous = state.envelope;
    state.envelope = { ...previous, store: next, pending: state.userId
      ? [...previous.pending, { id: crypto.randomUUID(), action }] : [] };
    state.failed = false;
    if (!persist(state)) {
      state.envelope = previous;
      return; // Do not claim a health edit was saved if the durable offline queue failed.
    }
    setStorageError(false);
    if (action.type === "reset" && state.userId) {
      try { localStorage.removeItem(state.key); }
      catch { setStorageError(true); }
    }
    setStore(next);
    void run.current(state);
  }, [storageKey]);

  useEffect(() => {
    const state: Active = {
      key: storageKey, userId, envelope: { version: 1, store: initialStore, baseline: initialStore, pending: [] },
      failed: false, running: false, cancelled: false,
    };
    active.current = state;
    setStorageError(false);
    setSyncStatus(userId ? "loading" : "guest");
    try {
      const envelopeRaw = userId ? localStorage.getItem(`${storageKey}:cloud-v1`) : null;
      if (envelopeRaw) {
        const value = JSON.parse(envelopeRaw);
        if (value.version !== 1 || !Array.isArray(value.pending)) throw new Error("Invalid queue");
        const restored = restoreStore(JSON.stringify(value.store));
        const baseline = restoreStore(JSON.stringify(value.baseline));
        // Reject corrupt queue entries rather than dispatching arbitrary persisted objects.
        for (const item of value.pending) {
          if (!item || typeof item.id !== "string" || !/^[0-9a-f-]{36}$/i.test(item.id) ||
            !item.action || !["profile/save", "food/add", "food/remove", "food/update-servings", "food/update-custom",
              "water/change", "weight/save", "exercise/add", "exercise/remove", "steps/save", "steps/remove", "reset"].includes(item.action.type)) throw new Error("Invalid queue");
          restoreStore(JSON.stringify(healthReducer(restored, item.action)));
        }
        state.envelope = { version: 1, store: restored, baseline, pending: value.pending };
      } else {
        const raw = localStorage.getItem(storageKey);
        const restored = restoreStore(raw);
        // Keep the pre-cloud account file untouched as a migration backup.
        state.envelope = { version: 1, store: restored, baseline: restored, pending: [] };
      }
      setStore(state.envelope.store);
      if (!persist(state)) state.failed = true;
    } catch {
      state.failed = true;
      setStorageError(true);
      setStore(initialStore);
    }
    setLoadedKey(storageKey);
    void run.current(state);
    const refresh = () => { void run.current(state); };
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    const offline = () => { if (!state.cancelled && userId) setSyncStatus("offline"); };
    window.addEventListener("online", refresh);
    window.addEventListener("offline", offline);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      state.cancelled = true;
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", offline);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [storageKey, userId]);

  return { store: loadedKey === storageKey ? store : initialStore, dispatch, ready: loadedKey === storageKey,
    storageError, syncStatus, retrySync: () => { if (active.current) void run.current(active.current); } };
}
