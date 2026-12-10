const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadSource } = require("./helpers/load-source.cjs");
const { decodeAIResponse } = loadSource("lib/ai-response");
const { foodAnalysisSchema } = loadSource("lib/food-analysis-schema");
const { analyzeFood, readAIConfig } = loadSource("lib/ai");
const { parseFoodAnalysis } = loadSource("lib/vision");
const { eggNutrition } = require("./helpers/photo-fixture.cjs");
const { providerRejection } = loadSource("lib/ai-provider-error");
const analysis = {
  scene: "ไข่ต้ม", coverage: "complete", warnings: [],
  items: [{ name: "ไข่ต้ม", foodId: 5, servings: 1, portion: "หนึ่งฟองผ่าสองซีก", confidence: "high", portionConfidence: "medium", nutrition: eggNutrition }],
};
const gemini = (text, finishReason = "STOP") => ({
  candidates: [{ finishReason, content: { parts: [{ thought: true, text: "not JSON reasoning" }, { text }] } }],
});
const config = readAIConfig({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "test-model", OPENROUTER_API_KEY: "test", OPENROUTER_MODEL: "openrouter/free" });
const image = "data:image/jpeg;base64,/9j/test";

test("decoder accepts a complete JSON document, BOM, and a single complete Markdown JSON fence", () => {
  for (const text of [JSON.stringify(analysis), `\uFEFF${JSON.stringify(analysis)}`, "```json\n" + JSON.stringify(analysis) + "\n```"]) {
    assert.deepEqual(decodeAIResponse("gemini", gemini(text)), analysis);
  }
});
test("decoder never repairs truncated JSON, extracts fragments or accepts trailing commentary", () => {
  for (const text of ['{"items":[', 'prefix {"items":[]} suffix', '{"items":[]} extra', "```json\n{\"items\":[]}", ""]) {
    assert.throws(() => decodeAIResponse("gemini", gemini(text)));
  }
});
test("token truncation is explicitly detected even if the shortened document parses", () => {
  assert.throws(() => decodeAIResponse("gemini", gemini(JSON.stringify(analysis), "MAX_TOKENS")), /ถูกตัด/);
  assert.throws(() => decodeAIResponse("openrouter", { choices: [{ finish_reason: "length", message: { content: "{}" } }] }), /ถูกตัด/);
});
test("blocked, empty and HTTP-200 error outputs cannot create nutrition entries or leak provider errors", () => {
  for (const payload of [
    { promptFeedback: { blockReason: "SAFETY" } },
    gemini("{}", "SAFETY"),
    { candidates: [] },
    { error: { message: "secret-provider-key-should-never-appear" } },
  ]) {
    assert.throws(() => decodeAIResponse("gemini", payload), error => !error.message.includes("secret-provider-key"));
  }
});
test("both providers receive the complete required nutrition schema and a larger output budget", async () => {
  await analyzeFood({ config, image, fallbackConsent: true, fetcher: async (_, init) => {
    const body = JSON.parse(init.body);
    assert.deepEqual(body.generationConfig.responseJsonSchema, foodAnalysisSchema);
    assert.equal(body.generationConfig.maxOutputTokens, 8192);
    assert.ok(body.generationConfig.responseJsonSchema.properties.items.items.required.includes("nutrition"));
    return Response.json(gemini(JSON.stringify(analysis)));
  } });
  await analyzeFood({ config: { ...config, geminiKey: "" }, image, fallbackConsent: false, fetcher: async (_, init) => {
    const body = JSON.parse(init.body);
    assert.equal(body.response_format.type, "json_schema");
    assert.equal(body.response_format.json_schema.strict, true);
    assert.deepEqual(body.response_format.json_schema.schema, foodAnalysisSchema);
    assert.equal(body.provider.max_price.prompt, 0);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(analysis) } }] });
  } });
});
test("safe range widening retains ingredient arithmetic and adds an explicit explanation", async () => {
  const raw = { ...analysis, items: [{ ...analysis.items[0], nutrition: { ...eggNutrition, low: 65, high: 77 } }] };
  let calls = 0;
  const result = await analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => {
    calls++; return Response.json(gemini(JSON.stringify(raw)));
  } });
  assert.equal(calls, 1);
  assert.equal(result.items[0].nutrition.kcal, 78);
  assert.equal(result.items[0].nutrition.high, 78);
  assert.match(result.items[0].nutrition.basis, /ขยายช่วง/);
  assert.deepEqual(parseFoodAnalysis(result).items, result.items);
});
test("invalid missing nutrition still fails closed with a specific safe message and no cross-provider retry", async () => {
  let calls = 0;
  const raw = { ...analysis, items: [{ ...analysis.items[0], nutrition: undefined }] };
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => {
    calls++; return Response.json(gemini(JSON.stringify(raw)));
  } }), /ไม่พบค่าประมาณแคลอรีจากภาพ/);
  assert.equal(calls, 1);
});
test("reversed ranges, negative grams and fabricated references are not normalized into valid meals", async () => {
  for (const nutrition of [
    { ...eggNutrition, low: 100, high: 50 },
    { ...eggNutrition, components: [{ ...eggNutrition.components[0], grams: -50 }] },
    { ...eggNutrition, components: [{ ...eggNutrition.components[0], referenceId: "made-up-source" }] },
  ]) {
    const raw = { ...analysis, items: [{ ...analysis.items[0], nutrition }] };
    await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => Response.json(gemini(JSON.stringify(raw))) }), /ตรวจผลวิเคราะห์ไม่ผ่าน/);
  }
});
test("provider schema has no grammar-expensive array caps or numeric bounds; required fields remain", () => {
  function walk(node) {
    if (!node || typeof node !== "object") return;
    for (const key of ["minItems", "maxItems", "minimum", "maximum", "minLength", "maxLength"]) assert.ok(!(key in node));
    if (node.type === "object") assert.deepEqual(node.required, Object.keys(node.properties));
    if (node.type === "number" || node.type === "integer") assert.equal(node.enum, undefined);
    for (const value of Object.values(node)) walk(value);
  }
  walk(foodAnalysisSchema);
  assert.ok(foodAnalysisSchema.properties.items.items.properties.nutrition);
});
test("Gemini schema-state rejection is identified without wrongly blaming credentials", async () => {
  let calls = 0;
  await assert.rejects(analyzeFood({ config, image, fallbackConsent: true, fetcher: async () => {
    calls++;
    return Response.json({ error: { message: "The specified schema produces a constraint that has too many states for serving." } }, { status: 400 });
  } }), error => error.message.includes("ไม่รองรับรูปแบบคำตอบ") && error.message.includes("ไม่จำเป็นต้องเปลี่ยน API key"));
  assert.equal(calls, 1);
});
test("authentication, model, permission and image errors are classified without raw-message leakage", async () => {
  for (const [status, message, expected] of [
    [400, "API key not valid: sensitive-test-value", "API key"],
    [401, "sensitive-test-value", "API key"],
    [403, "sensitive-test-value", "สิทธิ์"],
    [404, "sensitive-test-value", "model ID"],
    [400, "Unsupported image mime type sensitive-test-value", "รูปภาพ"],
  ]) {
    const result = await providerRejection(Response.json({ error: { message } }, { status }), "gemini");
    assert.ok(result.includes(expected));
    assert.ok(result.includes(String(status)));
    assert.ok(!result.includes("sensitive-test-value"));
  }
});
test("HTML error responses are handled safely instead of replacing the original rejection", async () => {
  const result = await providerRejection(new Response("<html>proxy failure</html>", { status: 400 }), "gemini");
  assert.ok(result.includes("HTTP 400"));
  assert.ok(!result.includes("<html>"));
});
