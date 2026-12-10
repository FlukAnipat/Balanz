const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadSource } = require("./helpers/load-source.cjs");
const { requestPhotoAnalysis } = loadSource("features/food/lib/analysis-request");
const { eggNutrition } = require("./helpers/photo-fixture.cjs");
const options = () => ({
  image: "data:image/jpeg;base64,/9j/test", fallbackConsent: false,
  signal: new AbortController().signal, online: () => true,
});
test("Safari Load failed and other browser fetch failures become actionable network errors without retry", async () => {
  for (const message of ["Load failed", "Failed to fetch", "NetworkError when attempting to fetch resource."]) {
    let calls = 0;
    await assert.rejects(requestPhotoAnalysis({ ...options(), fetcher: async () => {
      calls++; throw new TypeError(message);
    } }), error => error.kind === "network" && error.message.includes("รูปยังอยู่") && !error.message.includes(message));
    assert.equal(calls, 1);
  }
});
test("offline image requests are not uploaded or charged a provider request", async () => {
  let calls = 0;
  await assert.rejects(requestPhotoAnalysis({ ...options(), online: () => false, fetcher: async () => { calls++; } }), /ไม่มีอินเทอร์เน็ต/);
  assert.equal(calls, 0);
});
test("HTML gateway errors and invalid JSON are never exposed as JSON syntax errors", async () => {
  for (const status of [200, 502]) {
    await assert.rejects(requestPhotoAnalysis({ ...options(), fetcher: async () =>
      new Response("<html>gateway details</html>", { status }) }), error =>
      error.kind === "response" && !error.message.includes("<html>") && !error.message.includes("JSON"));
  }
});
test("HTTP timeout, oversized upload, expired login and quota failures get distinct messages", async () => {
  for (const [status, expected] of [[504, /นานเกินไป/], [413, /ใหญ่เกินไป/], [401, /เข้าสู่ระบบใหม่/], [429, /โควตา/]]) {
    await assert.rejects(requestPhotoAnalysis({ ...options(), fetcher: async () => new Response("", { status }) }), expected);
  }
});
test("client deadline cancels waiting and distinguishes a timeout from user cancellation", async () => {
  await assert.rejects(requestPhotoAnalysis({ ...options(), timeoutMs: 5, fetcher: async (_, init) =>
    new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))) }),
  error => error.kind === "timeout");
  const controller = new AbortController();
  const promise = requestPhotoAnalysis({ ...options(), signal: controller.signal, fetcher: async (_, init) =>
    new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))) });
  controller.abort();
  await assert.rejects(promise, error => error.name === "AbortError" && !error.kind);
});
test("successful photo request retains validation, provider metadata and explicit consent", async () => {
  const result = await requestPhotoAnalysis({ ...options(), fetcher: async (_, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.consent, true);
    assert.equal(body.fallbackConsent, false);
    assert.equal(init.cache, "no-store");
    return Response.json({
      scene: "ไข่ต้ม", coverage: "complete", warnings: [], provider: "gemini", model: "mock",
      items: [{ name: "ไข่ต้ม", foodId: 5, servings: 1, portion: "หนึ่งฟอง", confidence: "high", portionConfidence: "medium", nutrition: eggNutrition }],
    });
  } });
  assert.equal(result.items[0].nutrition.kcal, 78);
  assert.equal(result.provider, "gemini");
});
