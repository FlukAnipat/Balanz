const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { loadSource } = require("./helpers/load-source.cjs");
const { parseFoodAnalysis } = loadSource("lib/vision");
const { photoDraft, confirmPhotoDraft } = loadSource("features/food/lib/photo-review");
const { PhotoReview } = loadSource("features/food/components/photo-review");
const { analyzeFood, readAIConfig } = loadSource("lib/ai");
const { initialStore } = loadSource("lib/health");
const { getDaySummary } = loadSource("lib/diary");
const { restoreStore } = loadSource("lib/storage");
const { estimate, eggNutrition } = require("./helpers/photo-fixture.cjs");
const { parsePhotoNutrition } = loadSource("lib/photo-nutrition");
const egg = { name: "ไข่ต้ม", foodId: 5, servings: 1, confidence: "high", portion: "1 ฟอง ผ่าสองซีก", portionConfidence: "low", nutrition: eggNutrition };
const plate = {
  scene: "ข้าวขาหมูพร้อมผัก น้ำจิ้ม และไข่ต้มสองซีก",
  coverage: "uncertain", warnings: ["มองไม่เห็นปริมาณข้าวใต้เนื้อหมู"],
  items: [{ name: "ข้าวขาหมูรวมผักและน้ำจิ้ม ไม่รวมไข่", foodId: 0, servings: 1, confidence: "medium", portion: "ข้าวและขาหมูหนึ่งจาน รวมผักและน้ำจิ้ม", portionConfidence: "low", nutrition: estimate() }, egg],
};
test("whole-image parser preserves unmatched main dish alongside a matched egg", () => {
  const parsed = parseFoodAnalysis(plate);
  assert.equal(parsed.items.length, 2);
  assert.equal(parsed.items[0].foodId, 0);
  assert.equal(parsed.items[1].servings, 1);
  assert.equal(parsed.items[1].confidence, "high");
  assert.equal(parsed.items[1].portionConfidence, "low");
  assert.equal(parsed.coverage, "uncertain");
});
test("mismatched dish cannot borrow calories from an unrelated catalog entry", () => {
  const parsed = parseFoodAnalysis({ ...plate, items: [{ ...egg, name: "ข้าวขาหมู" }] });
  assert.equal(parsed.items[0].foodId, 0);
  assert.equal(photoDraft(parsed.items[0], "main").kcal, "78");
});
test("old incomplete format, missing portion uncertainty, and invalid coverage fail closed", () => {
  for (const value of [
    { items: [egg] },
    { ...plate, coverage: "certain" },
    { ...plate, warnings: ["x".repeat(301)] },
    { ...plate, items: [{ ...egg, portionConfidence: undefined }] },
    { ...plate, items: [{ ...egg, portion: "" }] },
    { ...plate, items: [{ ...egg, servings: 0 }] },
  ]) assert.throws(() => parseFoodAnalysis(value));
});
test("unmatched food is ready with image-estimated calories; unrelated raw nutrient fields are ignored", () => {
  const parsed = parseFoodAnalysis({ ...plate, items: [{ ...plate.items[0], kcal: 123, p: 100 }] });
  const draft = photoDraft(parsed.items[0], "main");
  assert.equal(draft.kcal, "700");
  assert.equal(confirmPhotoDraft(draft).customFood.kcal, 700);
  assert.equal(confirmPhotoDraft(draft).customFood.photoEstimate.kcal, 700);
  const confirmed = confirmPhotoDraft({ ...draft, kcal: "700" });
  assert.equal(confirmed.customFood.kcal, 700);
  assert.equal(confirmed.customFood.p, null);
  for (const kcal of ["", " ", "-1", "NaN", "10001"]) assert.equal(confirmPhotoDraft({ ...draft, kcal }), null);
  assert.equal(confirmPhotoDraft({ ...draft, kcal: "0" }).customFood.kcal, 0);
});
test("catalog portions, custom corrections and combined persistence use the same totals", () => {
  const eggDraft = photoDraft(egg, "egg");
  assert.equal(confirmPhotoDraft(eggDraft).customFood.kcal, 78);
  const edited = confirmPhotoDraft({ ...eggDraft, name: "ไข่ครึ่งฟอง", kcal: "38" });
  assert.equal(edited.customFood.name, "ไข่ครึ่งฟอง");
  assert.equal(edited.customFood.p, null);
  const main = confirmPhotoDraft({ ...photoDraft(plate.items[0], "main"), kcal: "700" });
  const date = "2026-12-10";
  const entries = [main, confirmPhotoDraft(eggDraft)].map((item, i) => ({ ...item, id: String(i), date, meal: "มื้อเช้า" }));
  const store = restoreStore(JSON.stringify({ ...initialStore, entries }));
  assert.equal(getDaySummary(store, date).totals.kcal, 778);
  assert.equal(store.entries[0].customFood.photoEstimate.kcal, 700);
  assert.equal(getDaySummary(store, date).incompleteNutrition, true);
});
test("review UI does not present an egg-only subtotal as the whole plate", () => {
  const html = renderToStaticMarkup(React.createElement(PhotoReview, {
    analysis: plate, initialMeal: "มื้อเช้า", formatKcal: String, onConfirm() {},
  }));
  assert.ok(html.includes(plate.scene));
  assert.ok(html.includes("อาจตรวจไม่ครบทั้งจาน"));
  assert.ok(html.includes("778"));
  assert.ok(html.includes("วิธีประเมินและแหล่งอ้างอิง"));
  assert.ok(html.includes("fdc.nal.usda.gov/food-details/173424/nutrients"));
  assert.ok(html.includes("ไม่ได้ยืนยันกับฐานข้อมูล"));
  assert.ok(html.includes("ชนิดอาหาร: สูง · ปริมาณ: ต่ำ"));
  assert.ok(html.includes("เพิ่มอาหารที่ตกหล่น"));
  assert.match(html, /type="submit"[^>]*disabled/);
  assert.ok(!html.includes("20–30%"));
});
test("provider prompt requests image calories with supplied references, egg halves and separate uncertainty", async () => {
  const config = readAIConfig({ GEMINI_API_KEY: "test", GEMINI_MODEL: "test" });
  const result = await analyzeFood({ config, image: "data:image/jpeg;base64,/9j/test", fallbackConsent: false, fetcher: async (_, init) => {
    const prompt = JSON.parse(init.body).contents[0].parts[0].text;
    assert.ok(prompt.includes("ENTIRE image"));
    assert.ok(prompt.includes("two halves are ONE egg"));
    assert.ok(prompt.includes("portionConfidence"));
    assert.ok(prompt.includes("NEVER omit"));
    assert.ok(prompt.includes("Estimate calories for EVERY visible item"));
    assert.ok(prompt.includes("Do not invent sources"));
    assert.ok(prompt.includes("173424"));
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(plate) }] } }] });
  } });
  assert.equal(result.scene, plate.scene);
  assert.equal(result.items[0].foodId, 0);
});
test("reference calories are server-calculated, not whatever density the model claims", () => {
  const value = parsePhotoNutrition({ ...eggNutrition, components: [{ ...eggNutrition.components[0], kcalPer100g: 1 }] });
  assert.equal(value.kcal, 78);
  assert.equal(value.components[0].kcalPer100g, 155);
});
test("invalid or absent image calorie estimates, fabricated references and impossible ranges fail closed", () => {
  for (const nutrition of [
    undefined,
    { ...eggNutrition, low: 100, high: 200 },
    { ...eggNutrition, high: 50 },
    { ...eggNutrition, components: [{ ...eggNutrition.components[0], grams: -1 }] },
    { ...eggNutrition, components: [{ ...eggNutrition.components[0], kcalPer100g: Infinity }] },
    { ...eggNutrition, components: [{ ...eggNutrition.components[0], referenceId: "https://fake.test" }] },
  ]) assert.throws(() => parseFoodAnalysis({ ...plate, items: [{ ...egg, nutrition }] }));
});
test("persisted image-calorie provenance cannot contradict stored calories or fixed reference densities", () => {
  const date = "2026-12-10";
  const confirmed = confirmPhotoDraft(photoDraft(egg, "egg"));
  const entry = { ...confirmed, id: "egg", date, meal: "มื้อเช้า" };
  const store = { ...initialStore, entries: [entry] };
  assert.equal(restoreStore(JSON.stringify(store)).entries[0].customFood.photoEstimate.kcal, 78);
  const badCalories = structuredClone(store);
  badCalories.entries[0].customFood.kcal = 1;
  assert.throws(() => restoreStore(JSON.stringify(badCalories)));
  const badReference = structuredClone(store);
  badReference.entries[0].customFood.photoEstimate.components[0].kcalPer100g = 1;
  assert.throws(() => restoreStore(JSON.stringify(badReference)));
});
