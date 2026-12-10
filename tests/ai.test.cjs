const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./helpers/load-ts.cjs");
const { analyzeFood, AnalysisError, readAIConfig, availableProviders, isFreeRouterModel } = loadTs("ai");
const { AIBudget } = loadTs("ai-budget");
const config = readAIConfig({
  GEMINI_API_KEY: "test-google-key", GEMINI_MODEL: "test-vision",
  OPENROUTER_API_KEY: "test-router-key", OPENROUTER_MODEL: "openrouter/free",
});
const { eggNutrition } = require("./helpers/photo-fixture.cjs");
const items = [{ name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "medium", portion: "หนึ่งฟอง ผ่าสองซีก", portionConfidence: "low", nutrition: eggNutrition }];
const analysis = { scene: "ไข่ต้มหนึ่งฟองผ่าสองซีก", coverage: "complete", warnings: [], items };
const image = "data:image/jpeg;base64,/9j/test";
const google = (data = analysis) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
const router = () => Response.json({ model: "test/vision:free", choices: [{ message: { content: JSON.stringify(analysis) } }] });

test("provider order prefers Gemini, then OpenRouter", () => {
  assert.deepEqual(availableProviders(config), ["gemini", "openrouter"]);
});
test("free model allowlist rejects paid and mixed model routes", () => {
  assert.ok(isFreeRouterModel("openrouter/free"));
  assert.ok(isFreeRouterModel("test/vision:free"));
  for (const model of ["openrouter/auto", "test/paid", "test/paid:free,paid", "test/model:nitro:free", ""]) assert.equal(isFreeRouterModel(model), false);
  const paid = readAIConfig({ OPENROUTER_API_KEY: "secret", OPENROUTER_MODEL: "test/paid" });
  assert.deepEqual(availableProviders(paid), []);
});
test("successful Gemini request does not call the backup", async () => {
  let calls = 0;
  const result = await analyzeFood({ config, image, fallbackConsent: true, fetcher: async (url, init) => {
    calls++; assert.match(url, /generativelanguage/);
    const body = JSON.parse(init.body);
    assert.ok(body.contents[0].parts[1].inline_data.data);
    assert.ok(!init.body.includes("test-google-key"));
    return google();
  } });
  assert.equal(calls, 1); assert.equal(result.provider, "gemini"); assert.equal(result.fallbackUsed, false);
});
test("Gemini quota failure uses free OpenRouter only with explicit fallback consent", async () => {
  let calls = 0;
  const result = await analyzeFood({ config, image, fallbackConsent: true, fetcher: async (url, init) => {
    if (++calls === 1) return new Response("", { status: 429 });
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "openrouter/free");
    assert.equal(body.provider.data_collection, "deny");
    assert.equal(body.provider.require_parameters, true);
    assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0, image: 0, request: 0 });
    assert.equal(body.models, undefined);
    assert.equal(body.messages[0].content[1].image_url.url, image);
    return router();
  } });
  assert.equal(calls, 2); assert.equal(result.provider, "openrouter"); assert.equal(result.fallbackUsed, true);
  assert.equal(result.model, "test/vision:free");
});
test("without fallback consent a quota error never sends the image to OpenRouter", async () => {
  let calls = 0;
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: false, fetcher: async () => { calls++; return new Response("", { status: 429 }); } }), e => e instanceof AnalysisError && e.status === 429);
  assert.equal(calls, 1);
});
test("auth or content rejection is not retried at another provider", async () => {
  for (const status of [400, 401, 403]) {
    let calls = 0;
    await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => { calls++; return new Response("", { status }); } }));
    assert.equal(calls, 1);
  }
});
test("no-food response is not retried and cannot create entries", async () => {
  let calls = 0;
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => { calls++; return google({ items: [] }); } }), e => e.status === 422);
  assert.equal(calls, 1);
});
test("malformed AI output fails validation without invented nutrition", async () => {
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => google({ ...analysis, items: [{ ...items[0], foodId: 999 }] }) }), e => e.status === 422);
});
test("network error can use the explicitly allowed backup", async () => {
  let calls = 0;
  const result = await analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => {
    if (++calls === 1) throw new TypeError("Network error");
    return router();
  } });
  assert.equal(result.fallbackUsed, true);
});
test("when both services are unavailable stop after two requests", async () => {
  let calls = 0;
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => { calls++; return new Response("", { status: 503 }); } }), e => e.status === 503);
  assert.equal(calls, 2);
});
test("OpenRouter can be primary if Gemini is not configured", async () => {
  const result = await analyzeFood({ config: readAIConfig({ OPENROUTER_API_KEY: "test" }), image, fallbackConsent: false, fetcher: async url => { assert.match(url, /openrouter/); return router(); } });
  assert.equal(result.provider, "openrouter"); assert.equal(result.fallbackUsed, false);
});
test("cancelled requests never start a provider call", async () => {
  const controller = new AbortController(); controller.abort();
  let calls = 0;
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, signal: controller.signal, fetcher: async () => { calls++; return google(); } }), e => e.status === 499);
  assert.equal(calls, 0);
});
test("optional second Gemini model reviews original image and returns corrected analysis without a third call", async () => {
  const reviewConfig = { ...config, geminiReviewModel: "test-review" };
  let calls = 0;
  const result = await analyzeFood({ config: reviewConfig, image, fallbackConsent: true, fetcher: async (url, init) => {
    calls++;
    if (calls === 1) return google();
    assert.match(url, /test-review:generateContent/);
    const body = JSON.parse(init.body);
    assert.ok(body.contents[0].parts[0].text.includes("SECOND visual reviewer"));
    assert.equal(body.contents[0].parts[1].inline_data.data, "/9j/test");
    return google({ ...analysis, warnings: ["ตรวจน้ำมันเพิ่มเติมแล้ว"] });
  } });
  assert.equal(calls, 2);
  assert.equal(result.model, "test-vision");
  assert.equal(result.reviewedBy, "test-review");
  assert.deepEqual(result.warnings, ["ตรวจน้ำมันเพิ่มเติมแล้ว"]);
});
test("failed second-model review returns a visible warning, not false validation or extra provider calls", async () => {
  let calls = 0;
  const result = await analyzeFood({ config: { ...config, geminiReviewModel: "test-review" }, image, fallbackConsent: true,
    fetcher: async () => ++calls === 1 ? google() : new Response("", { status: 429 }) });
  assert.equal(calls, 2);
  assert.equal(result.reviewedBy, undefined);
  assert.ok(result.warnings.some(warning => warning.includes("ไม่สำเร็จ")));
});
test("provider fallback consumes both calls and skips optional model review", async () => {
  let calls = 0;
  const result = await analyzeFood({ config: { ...config, geminiReviewModel: "test-review" }, image, fallbackConsent: true,
    fetcher: async () => ++calls === 1 ? new Response("", { status: 429 }) : router() });
  assert.equal(calls, 2);
  assert.equal(result.provider, "openrouter");
  assert.equal(result.reviewedBy, undefined);
});
test("configuring the primary model as reviewer never duplicates the same request", async () => {
  let calls = 0;
  await analyzeFood({ config: { ...config, geminiReviewModel: config.geminiModel }, image, fallbackConsent: true,
    fetcher: async () => { calls++; return google(); } });
  assert.equal(calls, 1);
});
test("missing configuration makes no network requests", async () => {
  await assert.rejects(analyzeFood({ config: readAIConfig({}), image, fallbackConsent: true, fetcher: async () => { assert.fail("Must not call provider"); } }), e => e.status === 503);
});
test("in-process budget enforces cooldown, daily cap and next-day reset", () => {
  const budget = new AIBudget(2);
  const now = Date.parse("2026-12-09T12:00:00Z");
  assert.equal(budget.consume(now), true);
  assert.equal(budget.consume(now), false);
  assert.equal(budget.consume(now + 10000), true);
  assert.equal(budget.consume(now + 20000), false);
  assert.equal(budget.consume(now + 86400000), true);
});
