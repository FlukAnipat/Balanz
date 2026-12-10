const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { loadSource } = require("./helpers/load-source.cjs");
const { initialStore } = loadSource("lib/health");
const { commitHealthAction, applyPending } = loadSource("lib/health-cloud");
const { restoreStore } = loadSource("lib/storage");
const date = "2026-12-10";
const action = (id, change) => ({ id, action: change });
function database() {
  let row = null;
  const receipts = new Set();
  return {
    get row() { return row; },
    transport: {
      async load() { return row ? structuredClone(row) : null; },
      async save(revision, id, store) {
        if (receipts.has(id)) return "applied";
        if ((row?.revision ?? 0) !== revision) return "conflict";
        row = { revision: revision + 1, store: structuredClone(store) };
        receipts.add(id);
        return "applied";
      },
    },
  };
}
test("all health features survive cloud action replay and persisted validation", async () => {
  const db = database();
  const changes = [
    { type: "profile/save", profile: { ...initialStore.profile, name: "ทดสอบ" } },
    { type: "food/add", entries: [{ id: "egg", date, meal: "มื้อเช้า", servings: 1, foodId: 5 }] },
    { type: "food/update-servings", id: "egg", servings: 2 },
    { type: "water/change", date, amount: 250 },
    { type: "weight/save", weight: { date, value: 60.5 } },
    { type: "exercise/add", exercise: { id: "walk", date, name: "เดิน", minutes: 30, kcal: 120 } },
    { type: "steps/save", days: [{ date, steps: 5000, source: "manual", updatedAt: new Date().toISOString() }] },
  ];
  for (const [i, change] of changes.entries()) await commitHealthAction(db.transport, action(String(i), change), initialStore);
  const store = restoreStore(JSON.stringify(db.row.store));
  assert.equal(store.profile.name, "ทดสอบ");
  assert.equal(store.entries[0].servings, 2);
  assert.equal(store.water[date], 250);
  assert.equal(store.weights[0].value, 60.5);
  assert.equal(store.exercises[0].minutes, 30);
  assert.equal(store.steps[date].steps, 5000);
});
test("two devices concurrently writing different features do not lose updates", async () => {
  const db = database();
  await Promise.all([
    commitHealthAction(db.transport, action("water", { type: "water/change", date, amount: 250 }), initialStore),
    commitHealthAction(db.transport, action("weight", { type: "weight/save", weight: { date, value: 61 } }), initialStore),
  ]);
  assert.equal(db.row.store.water[date], 250);
  assert.equal(db.row.store.weights[0].value, 61);
  assert.equal(db.row.revision, 2);
});
test("lost response retried after another device writes never doubles a water increment", async () => {
  const db = database();
  const water = action("stable-offline-id", { type: "water/change", date, amount: 250 });
  await commitHealthAction(db.transport, water, initialStore);
  await commitHealthAction(db.transport, action("other-device", { type: "water/change", date, amount: 500 }), initialStore);
  await commitHealthAction(db.transport, water, initialStore);
  assert.equal(db.row.store.water[date], 750);
  assert.equal(db.row.revision, 2);
});
test("queued offline removals and updates rebase onto the latest cloud record", async () => {
  const db = database();
  await commitHealthAction(db.transport, action("food", { type: "food/add", entries: [{ id: "egg", date, meal: "มื้อเช้า", servings: 1, foodId: 5 }] }), initialStore);
  const pending = [
    action("remove", { type: "food/remove", id: "egg" }),
    action("water", { type: "water/change", date, amount: 250 }),
  ];
  assert.equal(applyPending(db.row.store, pending).entries.length, 0);
  for (const item of pending) await commitHealthAction(db.transport, item, initialStore);
  assert.equal(db.row.store.entries.length, 0);
  assert.equal(db.row.store.water[date], 250);
});
test("reset clears cloud history instead of leaving records to return on another device", async () => {
  const db = database();
  await commitHealthAction(db.transport, action("water", { type: "water/change", date, amount: 250 }), initialStore);
  await commitHealthAction(db.transport, action("reset", { type: "reset" }), initialStore);
  assert.deepEqual(db.row.store, initialStore);
});
test("malformed remote records and endless revision conflicts never overwrite cloud history", async () => {
  let saves = 0;
  await assert.rejects(commitHealthAction({
    load: async () => ({ revision: 1, store: { ...initialStore, entries: [null] } }),
    save: async () => { saves++; return "applied"; },
  }, action("bad", { type: "water/change", date, amount: 250 }), initialStore));
  assert.equal(saves, 0);
  await assert.rejects(commitHealthAction({
    load: async () => null, save: async () => { saves++; return "conflict"; },
  }, action("conflict", { type: "water/change", date, amount: 250 }), initialStore), /อุปกรณ์อื่น/);
  assert.equal(saves, 5);
});
test("migration enforces per-user RLS, authenticated RPC writes, account pinning and durable idempotency", () => {
  const sql = fs.readFileSync("supabase/migrations/202612100001_health_sync.sql", "utf8");
  assert.ok(sql.includes("enable row level security"));
  assert.ok(sql.includes("auth.uid()) = user_id"));
  assert.ok(sql.includes("uid is distinct from expected_user_id"));
  assert.ok(sql.includes("pg_advisory_xact_lock"));
  assert.ok(sql.includes("expected_revision"));
  assert.ok(sql.includes("health_sync_receipts"));
  assert.ok(sql.includes("revoke all on public.health_stores from anon, authenticated"));
  assert.ok(sql.includes("grant select on public.health_stores to authenticated"));
  assert.ok(sql.includes("on delete cascade"));
});
