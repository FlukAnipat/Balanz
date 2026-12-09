import { defaultProfile, initialStore, type Store } from "./health";
import { isValidStore } from "./store-validation";

export const HEALTH_STORAGE_KEY = "balanz-v1";
export const THEME_STORAGE_KEY = "balanz-theme";

export function getHealthStorageKey(userId?: string) {
  // Anonymous v1 data remains separate and is never silently assigned to a signed-in account.
  return userId ? `${HEALTH_STORAGE_KEY}:user:${userId}` : HEALTH_STORAGE_KEY;
}

export function restoreStore(raw: string | null): Store {
  if (!raw) return initialStore;
  const value = JSON.parse(raw);
  if (!value || !value.profile || !Array.isArray(value.entries) || !Array.isArray(value.weights) || !Array.isArray(value.exercises)) {
    throw new Error("ข้อมูลที่บันทึกไว้ไม่อยู่ในรูปแบบที่รองรับ");
  }
  const restored = {
    ...initialStore,
    ...value,
    profile: { ...defaultProfile, ...value.profile },
    steps: value.steps || {},
  };
  if (!isValidStore(restored)) throw new Error("ข้อมูลที่บันทึกไว้ไม่สมบูรณ์ ไม่ได้เขียนทับข้อมูลเดิม");
  return restored;
}

export function downloadBackup(store: Store, date: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `balanz-${date}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
