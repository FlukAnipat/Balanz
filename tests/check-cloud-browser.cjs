// Actual production hydration and two isolated devices, mocked Supabase only.
// No servers, real accounts or external network requests.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium, expect } = require("@playwright/test");
const { loadEnvConfig } = require("@next/env");
const { loadSource } = require("./helpers/load-source.cjs");
loadEnvConfig(process.cwd());
const { getPublicSupabaseConfig } = loadSource("lib/supabase/config");
const config = getPublicSupabaseConfig();
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, ".next/server/app/index.html"), "utf8");
const userId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const rows = new Map(), receipts = new Set();
let failing = false;
let saves = 0;
const errors = [];
function session(id) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: id, exp, role: "authenticated" })}.test`,
    refresh_token: "mock-refresh", token_type: "bearer", expires_at: exp, expires_in: 3600,
    user: { id, email: `${id.slice(0, 4)}@example.test`, aud: "authenticated", role: "authenticated", user_metadata: {}, app_metadata: {} },
  };
}
(async () => {
  if (!config) throw new Error("Cloud browser checks require a public Supabase config in the production build (no secret).");
  const browser = await chromium.launch();
  try {
    async function device(id) {
      const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 1000 } });
      const authKey = `sb-${new URL(config.url).hostname.split(".")[0]}-auth-token`;
      await context.addInitScript(({ key, value }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      }, { key: authKey, value: session(id) });
      const page = await context.newPage();
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin === new URL(config.url).origin) {
          if (url.pathname === "/auth/v1/user") return route.fulfill({ json: session(id).user });
          if (url.pathname.startsWith("/rest/v1/")) {
            if (failing) return route.fulfill({ status: 503, json: { message: "mock offline" } });
            if (url.pathname === "/rest/v1/health_stores") {
              assert.equal(url.searchParams.get("user_id"), `eq.${id}`);
              return route.fulfill({ json: rows.get(id) ?? null });
            }
            if (url.pathname === "/rest/v1/rpc/save_health_store") {
              const body = route.request().postDataJSON();
              assert.equal(body.expected_user_id, id);
              const receipt = `${id}:${body.batch_id}`;
              if (receipts.has(receipt)) return route.fulfill({ json: { status: "applied" } });
              const current = rows.get(id);
              if ((current?.revision ?? 0) !== body.expected_revision) return route.fulfill({ json: { status: "conflict" } });
              rows.set(id, { revision: body.expected_revision + 1, data: body.next_data });
              receipts.add(receipt); saves++;
              return route.fulfill({ json: { status: "applied" } });
            }
          }
          return route.fulfill({ status: 404, body: "" });
        }
        if (url.origin !== "https://balanz.test") return route.abort();
        if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: html });
        if (url.pathname === "/api/analyze") return route.fulfill({ json: { providers: [], available: false } });
        if (url.pathname.startsWith("/_next/static/")) {
          const file = path.join(root, ".next/static", url.pathname.slice("/_next/static/".length));
          if (fs.existsSync(file)) return route.fulfill({ path: file });
        }
        return route.fulfill({ status: 404, body: "" });
      });
      await page.goto("https://balanz.test/");
      await expect(page.locator(".cloud-status")).toContainText("บันทึกออนไลน์แล้ว");
      return { page, context };
    }
    const first = await device(userId);
    await first.page.getByRole("button", { name: "ดื่มน้ำ 250 มล." }).click();
    await expect(first.page.locator(".water-number")).toContainText("0.25");
    await expect(first.page.locator(".cloud-status")).toContainText("บันทึกออนไลน์แล้ว");
    const second = await device(userId);
    await expect(second.page.locator(".water-number")).toContainText("0.25");
    const other = await device(otherId);
    await expect(other.page.locator(".water-number")).toContainText("0.00");
    await first.page.getByRole("button", { name: "เพิ่มอาหาร", exact: true }).click();
    await first.page.getByLabel("แคลอรี (kcal)", { exact: true }).fill("320");
    await first.page.getByRole("dialog").getByRole("button", { name: "บันทึกอาหาร", exact: true }).click();
    await expect(first.page.locator(".cloud-status")).toContainText("บันทึกออนไลน์แล้ว");
    await second.page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(second.page.locator(".logged-food")).toContainText("บันทึกแคลอรี");
    // Queue survives reload while backend is unavailable.
    failing = true;
    await first.page.getByRole("button", { name: "ดื่มน้ำ 250 มล." }).click();
    await expect(first.page.locator(".cloud-status")).toContainText("ยังไม่ซิงก์", { timeout: 30000 });
    await first.page.reload();
    await expect(first.page.locator(".water-number")).toContainText("0.50");
    await expect(first.page.locator(".cloud-status")).toContainText("ยังไม่ซิงก์", { timeout: 30000 });
    failing = false;
    await first.page.locator(".cloud-status").getByRole("button", { name: "ลองอีกครั้ง" }).click();
    await expect(first.page.locator(".cloud-status")).toContainText("บันทึกออนไลน์แล้ว");
    await second.page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(second.page.locator(".water-number")).toContainText("0.50");
    assert.equal(Object.values(rows.get(userId).data.water)[0], 500);
    assert.equal(rows.get(otherId).data.entries.length, 0);
    assert.equal(Object.keys(rows.get(otherId).data.water).length, 0);
    // Explicit history reset propagates to the second device, without touching another account.
    await first.page.getByRole("button", { name: "ความเป็นส่วนตัวและข้อควรรู้" }).click();
    first.page.once("dialog", dialog => dialog.accept());
    await first.page.getByRole("button", { name: "ลบข้อมูลของฉันทั้งหมด" }).click();
    await expect(first.page.locator(".cloud-status")).toContainText("บันทึกออนไลน์แล้ว");
    await second.page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(second.page.locator(".water-number")).toContainText("0.00");
    await expect(second.page.locator(".logged-food")).toHaveCount(0);
    assert.equal(rows.get(userId).data.entries.length, 0);
    assert.ok(saves >= 5);
    assert.deepEqual(errors, []);
    console.log("PASS cloud browser: two-device sync, account isolation, daily food/water, offline queue reload/retry; all Supabase responses mocked, zero external requests");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
