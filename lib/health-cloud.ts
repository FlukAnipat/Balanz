import type { Store } from "./health";
import type { HealthAction } from "./health-store";
import { healthReducer } from "./health-store";
import { isValidStore } from "./store-validation";

export type PendingHealthAction = { id: string; action: Exclude<HealthAction, { type: "hydrate" }> };
export type CloudSnapshot = { revision: number; store: Store };
export type CloudTransport = {
  load: () => Promise<CloudSnapshot | null>;
  save: (revision: number, batchId: string, store: Store) => Promise<"applied" | "conflict">;
};
export function applyPending(store: Store, pending: PendingHealthAction[]) {
  return pending.reduce((state, item) => healthReducer(state, item.action), store);
}
// One action per transaction: stable idempotency key survives offline reloads and lost responses.
export async function commitHealthAction(transport: CloudTransport, pending: PendingHealthAction, baseline: Store) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const remote = await transport.load();
    const next = healthReducer(remote?.store ?? baseline, pending.action);
    if (!isValidStore(next)) throw new Error("ข้อมูลสุขภาพไม่ถูกต้อง");
    if (await transport.save(remote?.revision ?? 0, pending.id, next) === "applied") return;
  }
  throw new Error("มีการแก้ไขจากอุปกรณ์อื่น กรุณาลองซิงก์อีกครั้ง");
}
